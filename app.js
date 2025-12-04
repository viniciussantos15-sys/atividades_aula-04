const { Client } = require('pg');
require('dotenv').config();

// Configuração do client usando variáveis do Docker
const client = new Client({
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.POSTGRES_DB
});

// ============================================
// FUNÇÕES DE VALIDAÇÃO
// ============================================

function validarCliente(nome, email) {
  const erros = [];
  if (!nome || nome.trim() === '') erros.push('Nome é obrigatório');
  else if (nome.length < 3) erros.push('Nome deve ter pelo menos 3 caracteres');

  if (!email || email.trim() === '') erros.push('Email é obrigatório');
  else if (!email.includes('@')) erros.push('Email inválido');

  return erros;
}

function validarProduto(nome, preco) {
  const erros = [];
  if (!nome || nome.trim() === '') erros.push('Nome é obrigatório');
  if (!preco || preco <= 0) erros.push('Preço deve ser maior que zero');
  return erros;
}

// ============================================
// FUNÇÕES DE CLIENTE
// ============================================

async function adicionarCliente(nome, email, telefone = '') {
  const erros = validarCliente(nome, email);
  if (erros.length > 0) {
    console.error('❌ Erros de validação:');
    erros.forEach(e => console.error(`  - ${e}`));
    return false;
  }

  try {
    const resultado = await client.query(
      'INSERT INTO clientes (nome, email, telefone) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING RETURNING id',
      [nome, email, telefone]
    );

    if (resultado.rows.length === 0) {
      console.warn(`⚠️ Cliente "${nome}" já existe e foi ignorado.`);
      return false;
    }

    console.log(`✅ Cliente "${nome}" adicionado com sucesso! (ID: ${resultado.rows[0].id})`);
    return true;

  } catch (erro) {
    console.error('❌ Erro:', erro.message);
    return false;
  }
}

async function listarClientes() {
  const resultado = await client.query(
    'SELECT id, nome, email, telefone FROM clientes ORDER BY nome'
  );

  console.log('\n📋 CLIENTES CADASTRADOS');
  console.log('='.repeat(80));

  if (resultado.rows.length === 0) {
    console.log('Nenhum cliente cadastrado');
  } else {
    resultado.rows.forEach(c => {
      console.log(`[${c.id}] ${c.nome} | ${c.email} | ${c.telefone || '-'}`);
    });
    console.log(`\nTotal: ${resultado.rows.length} cliente(s)`);
  }
}

// ============================================
// FUNÇÕES DE PRODUTO
// ============================================

async function adicionarProduto(nome, preco, estoque = 0) {
  const erros = validarProduto(nome, preco);
  if (erros.length > 0) {
    console.error('❌ Erros de validação:');
    erros.forEach(e => console.error(`  - ${e}`));
    return false;
  }

  try {
    const resultado = await client.query(
      'INSERT INTO produtos (nome, preco, estoque) VALUES ($1, $2, $3) ON CONFLICT (nome) DO NOTHING RETURNING id',
      [nome, preco, estoque]
    );

    if (resultado.rows.length === 0) {
      console.warn(`⚠️ Produto "${nome}" já existe e foi ignorado.`);
      return false;
    }

    console.log(`✅ Produto "${nome}" adicionado com sucesso! (ID: ${resultado.rows[0].id})`);
    return true;

  } catch (erro) {
    console.error('❌ Erro:', erro.message);
    return false;
  }
}

async function listarProdutos() {
  const resultado = await client.query(
    'SELECT id, nome, preco, estoque FROM produtos ORDER BY nome'
  );

  console.log('\n📦 PRODUTOS CADASTRADOS');
  console.log('='.repeat(80));

  if (resultado.rows.length === 0) {
    console.log('Nenhum produto cadastrado');
  } else {
    let totalValor = 0;
    resultado.rows.forEach(p => {
      const preco = Number(p.preco);
      const estoque = Number(p.estoque);
      const valor = preco * estoque;
      totalValor += valor;
      console.log(`[${p.id}] ${p.nome} | R$ ${preco.toFixed(2)} | Estoque: ${estoque}`);
    });

    console.log(`\nTotal: ${resultado.rows.length} produto(s)`);
    console.log(`Valor total em estoque: R$ ${totalValor.toFixed(2)}`);
  }
}

// ============================================
// FUNÇÃO PRINCIPAL
// ============================================

async function main() {
  console.log('🏪 SISTEMA DE GERENCIAMENTO DE LOJA\n');

  try {
    await client.connect();

    console.log('--- Adicionando Clientes ---');
    await adicionarCliente('Déric Martins', 'martins@email.com', '11999999999');
    await adicionarCliente('Maria Santos', 'maria@email.com', '11988888888');
    await adicionarCliente('Pedro Oliveira', 'pedro@email.com', '11977777777');

    await listarClientes();

    console.log('\n--- Adicionando Produtos ---');
    await adicionarProduto('Notebook Dell', 3500.00, 5);
    await adicionarProduto('Mouse Logitech', 80.00, 25);
    await adicionarProduto('Teclado Mecânico', 350.00, 10);
    await adicionarProduto('Monitor LG 24"', 800.00, 8);

    await listarProdutos();

    console.log('\n✅ Operações concluídas!');

  } catch (erro) {
    console.error('❌ Erro na execução:', erro.message);
  } finally {
    await client.end();
  }
}

// Executar
main();
