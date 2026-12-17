\getenv password app_password
create role ozmadb login password :'password';
create database ozmadb owner ozmadb;
