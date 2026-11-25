const umzug = require('./migrator');

async function runMigrations() {
  try {
    console.log('Verificando e executando migrações pendentes...');
    const migrations = await umzug.up();
    if (migrations.length === 0) {
      console.log('Nenhuma migração pendente.');
    } else {
      console.log('Migrações executadas com sucesso:', migrations.map(m => m.name));
    }
  } catch (error) {
    console.error('Erro ao executar migrações:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  runMigrations().then(() => process.exit(0));
}

module.exports = runMigrations;
