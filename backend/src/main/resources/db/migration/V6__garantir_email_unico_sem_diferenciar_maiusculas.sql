-- O login ignora maiusculas; a unicidade deve ter a mesma semantica,
-- inclusive em cadastros concorrentes. Duplicatas preexistentes impedem
-- a migration, sem remover ou modificar usuarios automaticamente.
CREATE UNIQUE INDEX uk_usuario_email_ignore_case ON tb_usuario (LOWER(email));
