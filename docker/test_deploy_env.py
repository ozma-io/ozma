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
            subprocess.run(['bash', '-c', setup + '\n' + write_env + '\nstage_write_env\n',
                            'deploy.sh', '--local', '--env', str(root / 'input.env')],
                           cwd=root, env=env, check=True, capture_output=True)
            result = subprocess.run(['docker', 'compose', '--env-file', str(root / 'ozma/.env'),
                                     '-f', str(root / 'compose.yaml'), 'config', '--format', 'json'],
                                    cwd=root, check=True, capture_output=True, text=True)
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
                                    cwd=root, check=True, capture_output=True, text=True)
            self.assertIn('ADMIN_PASSWORD=' + password + '\n', result.stdout)



if __name__ == '__main__':
    unittest.main()
