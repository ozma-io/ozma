import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]


class DeployEnvTest(unittest.TestCase):
    def test_password_survives_deploy_and_compose(self):
        script = (ROOT / 'deploy.sh').read_text()
        setup = script[:script.index('stage_preflight() {')]
        write_env = script[script.index('compose_env_value() {'):script.index('\nstage_write_env\n')]
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'ozma').mkdir()
            (root / 'input.env').write_text(
                'DOMAIN=example.com\nADMIN_EMAIL=admin@example.com\n'
                'ADMIN_PASSWORD="abc # def"\nOZMA_USER_EMAIL=user@example.com\n'
                'OZMA_USER_PASSWORD=test\nOZMADB_CLIENT_SECRET="secret # value"\n'
            )
            (root / 'compose.yaml').write_text(
                'services:\n  keycloak:\n    image: example\n    environment:\n'
                '      ADMIN_PASSWORD: ${ADMIN_PASSWORD}\n'
                '      OZMADB_CLIENT_SECRET: ${OZMADB_CLIENT_SECRET}\n'
            )
            env = dict(os.environ, HOME=directory)
            for key in ("ADMIN_PASSWORD", "OZMADB_CLIENT_SECRET", "VALUE"):
                env.pop(key, None)
            subprocess.run(['bash', '-c', setup + '\n' + write_env + '\nstage_write_env\n',
                            'deploy.sh', '--local', '--env', str(root / 'input.env')],
                           cwd=root, env=env, check=True, capture_output=True)
            result = subprocess.run(['docker', 'compose', '--env-file', str(root / 'ozma/.env'),
                                     '-f', str(root / 'compose.yaml'), 'config', '--format', 'json'],
                                    cwd=root, env=env, check=True, capture_output=True, text=True)
            values = json.loads(result.stdout)['services']['keycloak']['environment']
            self.assertEqual(values['ADMIN_PASSWORD'], 'abc # def')
            self.assertEqual(values['OZMADB_CLIENT_SECRET'], 'secret # value')

            password = 'quote" slash\\ dollar$VALUE and # hash'
            subprocess.run(['bash', '-c', setup + '\n' + write_env + '\nstage_write_env\n',
                            'deploy.sh', '--local', '--env', str(root / 'input.env'),
                            '--admin-password', password],
                           cwd=root, env=env, check=True, capture_output=True)
            result = subprocess.run(['docker', 'compose', '--env-file', str(root / 'ozma/.env'),
                                     '-f', str(root / 'compose.yaml'), 'config', '--environment'],
                                    cwd=root, env=env, check=True, capture_output=True, text=True)
            self.assertIn('ADMIN_PASSWORD=' + password + '\n', result.stdout)



    def check_input(self, compose=False):
        script = (ROOT / 'deploy.sh').read_text()
        setup = script[:script.index('stage_preflight() {')]
        writer = script[script.index('compose_env_value() {'):script.index('\nstage_write_env\n')]
        cases = [
            (r'"ab\"cd # ef" # "comment"', 'ab"cd # ef'),
            (r"'it\'s # ok'", "it's # ok"),
            (r'"path\\to\\file"', r'path\to\file'),
            (r'"end\\"', 'end\\'),
            (r'"quote\" slash\\ dollar$$VALUE and # hash"', 'quote" slash\\ dollar$VALUE and # hash'),
            (r"'$VALUE $$ \t'", r'$VALUE $$ \t'),
            ('abc#def # comment', 'abc#def'),
            ('"abc # def"', 'abc # def'),
        ]
        if not compose:
            cases.extend([
                (r'"a\nb\rc\td\n"', 'a\nb\rc\td\n'),
                ("'line one\nline two'", 'line one\nline two'),
                (r'"a\\\"b"', 'a\\"b'),
                (r'"$VALUE $(false)"', '$VALUE $(false)'),
            ])

        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'ozma').mkdir()
            env = dict(os.environ, HOME=directory)
            keys = ('ADMIN_PASSWORD', 'OZMA_USER_PASSWORD', 'OZMADB_CLIENT_SECRET')
            for key in (*keys, 'VALUE'):
                env.pop(key, None)
            source = root / 'input.env'
            generated = root / 'ozma/.env'
            (root / 'compose.yaml').write_text('services:\n  probe:\n    image: example\n')

            def run(args, check=True):
                return subprocess.run(args, cwd=root, env=env, check=check,
                                      stdin=subprocess.DEVNULL, capture_output=True)

            def read_compose(path):
                result = run(['docker', 'compose', '--env-file', str(path),
                              '-f', 'compose.yaml', 'config', '--environment'])
                return dict(line.split('=', 1) for line in result.stdout.decode().splitlines()
                            if '=' in line)

            defaults = 'DOMAIN=example.com\nADMIN_EMAIL=a@example.com\nOZMA_USER_EMAIL=u@example.com\n'
            dump = r"""printf '%s\0' "$ADMIN_PASSWORD" "$OZMA_USER_PASSWORD" "$OZMADB_CLIENT_SECRET" """
            for raw, expected in cases:
                with self.subTest(raw=raw):
                    source.write_text(defaults + ''.join(f'{key}={raw}\n' for key in keys))
                    result = run(['bash', '-c', setup + writer + '\nstage_write_env >/dev/null\n' + dump,
                                  'deploy.sh', '--local', '--env', str(source)])
                    self.assertEqual(result.stdout, (expected.encode() + b'\0') * 3)
                    if compose:
                        before, after = read_compose(source), read_compose(generated)
                        for key in ('ADMIN_PASSWORD', 'OZMADB_CLIENT_SECRET'):
                            self.assertEqual(before[key], expected)
                            self.assertEqual(after[key], expected)
                    else:
                        result = run(['bash', '-c', setup + dump, 'deploy.sh', '--local',
                                      '--env', str(generated), '--domain', 'example.com',
                                      '--ozma-email', 'u@example.com', '--ozma-password', 'test'])
                        self.assertEqual(result.stdout, f'{expected}\0test\0{expected}\0'.encode())

            for raw in ['"unfinished', "'unfinished", '"closed"junk']:
                source.write_text(defaults + f'ADMIN_PASSWORD={raw}\nOZMA_USER_PASSWORD=test\n')
                result = run(['bash', '-c', setup, 'deploy.sh', '--local', '--env', str(source)],
                             check=False)
                self.assertNotEqual(result.returncode, 0)
                self.assertNotIn(raw.encode(), result.stdout + result.stderr)

    def test_input_roundtrip(self):
        self.check_input()

    def test_input_matches_compose(self):
        self.check_input(compose=True)


if __name__ == '__main__':
    unittest.main()
