#!/usr/bin/env python3

import argparse
import json
import sys
import hashlib
import base64
import os


ITERATIONS = 180000


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--external-origin", type=str, required=True)
    parser.add_argument("--admin-email", type=str, required=True)
    parser.add_argument("--admin-password", type=str, required=True)
    parser.add_argument("--ozmadb-client-secret", type=str, default=None)
    parser.add_argument(
        "--locales",
        type=str,
        default=None,
        help="Comma-separated login page languages, e.g. 'en,ru'. Overrides the realm file.",
    )
    parser.add_argument(
        "--default-locale",
        type=str,
        default=None,
        help="Language used when the browser asks for an unsupported one.",
    )
    args = parser.parse_args()

    realm = json.load(sys.stdin)
    
    # Replace admin email placeholder
    for user in realm.get("users", []):
        if user.get("id") == "admin":
            user["username"] = args.admin_email
            user["email"] = args.admin_email
            
            # Update password credentials
            for credential in user.get("credentials", []):
                if credential.get("type") == "password":
                    # Generate a random salt
                    salt = os.urandom(16)
                    salt_b64 = base64.b64encode(salt).decode('utf-8')
                    
                    # Hash the password with the salt
                    pwd_hash = hashlib.pbkdf2_hmac('sha256', args.admin_password.encode('utf-8'), salt, ITERATIONS)
                    pwd_hash_b64 = base64.b64encode(pwd_hash).decode('utf-8')
                    
                    # Set credential data in Keycloak format
                    credential["credentialData"] = json.dumps({"hashIterations": ITERATIONS, "algorithm": "pbkdf2-sha256"})
                    credential["secretData"] = json.dumps({"salt": salt_b64, "value": pwd_hash_b64})
    
    # Replace ozmadb client secret if provided
    if args.ozmadb_client_secret is not None:
        for client in realm.get("clients", []):
            if client.get("clientId") == "ozmadb":
                client["secret"] = args.ozmadb_client_secret
                break

    # Override the languages of the login pages if requested
    if args.locales is not None:
        locales = [locale.strip() for locale in args.locales.split(",") if locale.strip()]
        if not locales:
            parser.error("--locales must list at least one locale")
        realm["internationalizationEnabled"] = True
        realm["supportedLocales"] = locales
        realm["defaultLocale"] = locales[0]

    if args.default_locale is not None:
        args.default_locale = args.default_locale.strip()
        if args.default_locale not in realm.get("supportedLocales", []):
            parser.error(
                f"--default-locale '{args.default_locale}' is not one of the supported locales "
                f"{realm.get('supportedLocales', [])}"
            )
        realm["defaultLocale"] = args.default_locale

    # Replace EXTERNAL_ORIGIN placeholders in clients
    for client in realm.get("clients", []):
        # Update redirectUris
        if "redirectUris" in client:
            client["redirectUris"] = [uri.replace("{EXTERNAL_ORIGIN}", args.external_origin) 
                                     for uri in client["redirectUris"]]
        
        # Update webOrigins
        if "webOrigins" in client:
            client["webOrigins"] = [origin.replace("{EXTERNAL_ORIGIN}", args.external_origin) 
                                   for origin in client["webOrigins"]]
    
    # Output the modified realm configuration
    json.dump(realm, sys.stdout, indent=2)


if __name__ == "__main__":
    main()
