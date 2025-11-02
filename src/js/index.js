// --- INÍCIO: Configuração do Firebase ---
const firebaseConfig = {
  apiKey: "AIzaSyCJTj3BTioM684gfaLK5l2wUTs4X1TiDqs",
  authDomain: "projetoescola-5339e.firebaseapp.com",
  projectId: "projetoescola-5339e",
  storageBucket: "projetoescola-5339e.firebasestorage.app",
  messagingSenderId: "562710167723",
  appId: "1:562710167723:web:819fda1c147ce5ce8c37ee",
  measurementId: "G-XS8RQPL2Z8"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// Adicionadas inicializações globais
let tentativas = 1;
let tempoInicio = null;
// contador de acertos no modo "Iniciar" (usado para pontuação)
window.correctAnswers = window.correctAnswers || 0;
// --- Remoção automática de dados do nick 'Teste1' (limpeza local) ---
function purgeTeste1Data() {
  try {
    const target = 'teste1';
    // limpa nome salvo se for Teste1
    try {
      const nome = localStorage.getItem('nomeQuiz');
      if (nome && String(nome).trim().toLowerCase() === target) {
        localStorage.removeItem('nomeQuiz');
        console.info('Limpeza: nomeQuiz removido (Teste1)');
      }
    } catch (e) { /* ignore */ }

    // currentSession
    try {
      const sessRaw = localStorage.getItem('currentSession');
      if (sessRaw) {
        const sess = JSON.parse(sessRaw);
        if (sess && String(sess.nome || '').trim().toLowerCase() === target) {
          localStorage.removeItem('currentSession');
          console.info('Limpeza: currentSession removida (Teste1)');
        }
      }
    } catch (e) { /* ignore */ }

    // chaves de ranking locais comuns
    const rankingKeys = ['rankingLocal_v1', 'ranking', 'rankingLocal', 'rankingLocal_v2'];
    rankingKeys.forEach(k => {
      try {
        const raw = localStorage.getItem(k);
        if (!raw) return;
        const arr = JSON.parse(raw || '[]');
        if (!Array.isArray(arr)) return;
        const filtered = arr.filter(item => {
          const n = String(item.nome || item.name || '').trim().toLowerCase();
          return n !== target;
        });
        if (filtered.length !== arr.length) {
          localStorage.setItem(k, JSON.stringify(filtered));
          console.info(`Limpeza: removidas entradas '${target}' da key ${k}`);
        }
      } catch (e) { /* ignore */ }
    });

    // userStats_v1 (objeto keyed by nome)
    try {
      const key = 'userStats_v1';
      const raw = localStorage.getItem(key);
      if (raw) {
        const all = JSON.parse(raw || '{}');
        let changed = false;
        Object.keys(all).forEach(n => {
          if (String(n || '').trim().toLowerCase() === target) {
            delete all[n];
            changed = true;
          }
        });
        if (changed) {
          localStorage.setItem(key, JSON.stringify(all));
          console.info('Limpeza: removido userStats_v1 para Teste1');
        }
      }
    } catch (e) { /* ignore */ }

    // usuarioNome (fallback)
    try {
      const un = localStorage.getItem('usuarioNome');
      if (un && String(un).trim().toLowerCase() === target) {
        localStorage.removeItem('usuarioNome');
        console.info('Limpeza: usuarioNome removido (Teste1)');
      }
    } catch (e) { /* ignore */ }

  } catch (err) {
    console.warn('Erro durante purgeTeste1Data:', err);
  }
}

// executa limpeza imediata ao carregar o script
try { purgeTeste1Data(); } catch (e) { /* ignore */ }
// --- FIM: Limpeza Teste1 ---
// --- FIM: Configuração do Firebase ---


// Cria os botões das fases dinamicamente (agora garante nome antes de iniciar)
const botoesFases = document.getElementById('botoes-fases');
for (let i = 1; i <= 15; i++) {
    const btn = document.createElement('button');
    btn.textContent = i;
    btn.className = 'botao-fase';
    btn.onclick = () => garantirNomeEDepois(() => iniciarFase(i));
    // título explicativo quando bloqueado
    btn.title = 'Complete o modo "Iniciar" primeiro para desbloquear';
    botoesFases.appendChild(btn);
}

// Funções para bloquear/desbloquear botões de fase
function setPhaseButtonsLocked(locked) {
  const container = document.getElementById('botoes-fases');
  if (!container) return;
  container.querySelectorAll('button.botao-fase').forEach(btn => {
    btn.disabled = !!locked;
    if (locked) {
      btn.classList.add('fase-bloqueada');
      btn.style.opacity = '0.45';
      btn.style.cursor = 'not-allowed';
    } else {
      btn.classList.remove('fase-bloqueada');
      btn.style.opacity = '';
      btn.style.cursor = '';
      btn.title = '';
    }
  });
}

function initPhaseButtonsLockState() {
  const unlocked = localStorage.getItem('fasesUnlocked') === '1';
  setPhaseButtonsLocked(!unlocked);
}

// initialize lock state agora
initPhaseButtonsLockState();

// Referências dos containers
const telaInicial = document.getElementById('tela-inicial');
const quizContainer = document.getElementById('quiz-container');

// Estrutura das perguntas e respostas
const fases = [
    // Fase 1
    {
    pergunta: 'A Ecologia é a ciência estudam principalmente?',
        opcoes: [
            'O funcionamento do corpo humano',
            'A relação dos seres vivos entre si e com o ambiente', // correta
            'O movimento dos astros no universo',
            'A origem do planeta Terra'
        ],
        correta: 1 // índice da resposta correta
    },
    // Fase 2
    {
        pergunta: 'O ciclo do nitrogênio é influenciado por fatores?',
        opcoes: [
            'Apenas bióticos',
            'Apenas abióticos',
            'Tanto bióticos quanto abióticos', // correta
            'Nenhum deles'
        ],
        correta: 2
    },
    // Fase 3
    {
        pergunta: 'De um exemplo direto de fator abiótico no ecossistema marinho:',
        opcoes: [
            'Baleia',
            'Algas',
            'Salinidade', // correta
            'Coral'
        ],
        correta: 2
    },
    // Fase 4
    {
        pergunta: 'Sobre decompositores, é correto afirmar que?',
        opcoes: [
            'Transformam matéria orgânica em nutrientes inorgânicos', // correta
            'Produzem alimento por fotossíntese',
            'São consumidores primários',
            'Não têm importância para o ciclo da vida'
        ],
        correta: 0
    },
    // Fase 5
    {
        pergunta: 'O conjunto dos seres vivos de uma região é chamado de?',
        opcoes: [
            'Biotopo',
            'Nicho ecológico',
            'Comunidade biótica', // correta
            'Habitat'
        ],
        correta: 2
    },
    // Fase 6
    {
        pergunta: 'A junção de diferentes cadeias alimentares forma uma complexa relação de transferência de energia e matéria, denominada?',
        opcoes: [
            'Teia alimentar', // correta
            'Ciclo da matéria',
            'Nivel Trófico',
            'Cadeia trófica'
        ],
        correta: 0
    },
    // Fase 7
    {
        pergunta: 'Sobre fatores abióticos, qual alternativa descreve corretamente a influência da salinidade em ecossistemas aquáticos?',
        opcoes: [
            'Controla apenas a reprodução dos animais marinhos',
            'Determina a distribuição e diversidade de espécies', // correta
            'Aumenta a fotossíntese em plantas terrestres',
            'Reduz a absorção de oxigênio pelas plantas aquáticas'
        ],
        correta: 1
    },
    // Fase 8
    {
        pergunta: 'Em ecossistemas aquáticos, a disponibilidade de luz diminui conforme a profundidade aumenta. Isso afeta diretamente?',
        opcoes: [
            'A concentração de sais minerais na água',
            'A eficiência da respiração dos peixes',
            'A velocidade do ciclo do carbono',
            'A produtividade primária das algas e plantas submersas' // correta
        ],
        correta: 3
    },
    // Fase 9
    {
        pergunta: 'Em uma pirâmide de energia, a diminuição drástica da base (produtores) causaria principalmente?',
        opcoes: [
            'Aumento da biomassa dos consumidores terciários',
            'Estabilidade nos níveis tróficos superiores',
            'Colapso da cadeia alimentar por falta de energia', // correta
            'Aumento da eficiência de transferência de energia'
        ],
        correta: 2
    },
    // Fase 10
    {
        pergunta: 'Pode ser dividida em escalas de números, biomassa ou energia?',
        opcoes: [
            'Cadeia alimentar',
            'Teia alimentar',
            'Fluxo de energia',
            'Pirâmides ecológicas' // correta
        ],
        correta: 3
    },
    // Fase 11
    {
        pergunta: 'Um individuo captura e mata outro individuo de uma espécie diferente para se alimentar. Essa relação ecológica é chamada de?',
        opcoes: [
            'Predatismo', // correta
            'Parasitismo',
            'Competição interespecifica',
            'Mutualismo'
        ],
        correta: 0
    },
    // Fase 12
    {
        pergunta: 'A respeito do fluxo de energia em cadeias alimentares, qual alternativa é correta?',
        opcoes: [
            'A energia flui de decompositores para consumidores primários.',
            'A energia se mantém constante em cada nível trófico.',
            'A energia nunca retorna ao nível anterior, sendo sempre dissipada em forma de calor.', // correta
            'A transferência de energia é maior do topo para a base da cadeia.'
        ],
        correta: 2
    },
    // Fase 13
    {
        pergunta: 'A radiação solar ultravioleta (UV) é considerada um fator abiótico com forte impacto ecológico. Qual efeito mais direto ela exerce nos organismos vivos?',
        opcoes: [
            'Aumento da fotossíntese em altas altitudes.',
            'Danos no DNA celular, causando mutações e alterações populacionais.', // correta
            'Redução da taxa de decomposição em solos áridos.',
            'Melhoria da eficiência respiratória em animais ectotérmicos.'
        ],
        correta: 1
    },
    // Fase 14
    {
        pergunta: 'Relação ecológica em que um organismo vive no interior ou sobre o corpo de outro ser vivo, de onde retira seu alimento, geralmente causando-lhe prejuizo, é denominada?',
        opcoes: [
            'Comensalismo.',
            'Parasitismo.', // correta
            'Predatismo.',
            'Mutualismo.'
        ],
        correta: 1
    },
    // Fase 15
    {
        pergunta: 'Um individuo obtém proteção ao se associar a outro, sem causar-lhe prejuizo nem beneficio, caracterizan o tipo de relação ecológica denominada?',
        opcoes: [
            'Mutualismo.',
            'Comensalismo.', // correta
            'Parasitismo.',
            'Protocooperação.'
        ],
        correta: 1
    },
    // Adicione mais fases aqui
];


// Variáveis de controle do modo aleatório
let modoAleatorio = false;
let fasesRestantes = [];
let fasesRespondidas = [];

// Função para iniciar a fase (por botão ou progressivo)
function iniciarFase(numeroFase, aleatorio = false) {
    telaInicial.style.display = 'none';
    quizContainer.style.display = 'block';
    window.faseAtual = numeroFase;
    modoAleatorio = aleatorio;
    mostrarPergunta(numeroFase);
}

function mostrarPergunta(numeroFase) {
    const fase = fases[numeroFase - 1];
    if (!fase) return;
    const perguntaEl = document.getElementById('pergunta');
    perguntaEl.textContent = fase.pergunta;
    perguntaEl.style.color = '#fff';
    const opcoesDiv = document.getElementById('opcoes-imagens');
    opcoesDiv.innerHTML = '';
    fase.opcoes.forEach((texto, idx) => {
        const btn = document.createElement('button');
        btn.className = 'opcao-resposta';
        btn.textContent = texto;
        btn.onclick = () => checarResposta(idx, fase.correta);
        opcoesDiv.appendChild(btn);
    });
}

function checarResposta(indice, correta) {
    if (indice === correta) {
        if (modoAleatorio) {
            fasesRespondidas.push(window.faseAtual);
            // atualiza streak atual e recorde
            window.streakCurrent = (window.streakCurrent || 0) + 1;
      // conta acerto para pontuação (modo Iniciar)
      window.correctAnswers = (Number(window.correctAnswers) || 0) + 1;
            if ((window.bestSeq || 0) < window.streakCurrent) {
                window.bestSeq = window.streakCurrent;
                const nome = localStorage.getItem('nomeQuiz') || getUsuarioAtual();
                saveUserStats(nome, { bestSeq: window.bestSeq });
            }
            // próxima fase ou fim
            if (fasesRestantes.length > 0) {
                const proxima = fasesRestantes.shift();
                iniciarFase(proxima, true);
            } else {
                // Ganhou!
                mostrarRankingFinal();
            }
        } else {
            mostrarModalAcertoFase();
        }
    } else {
        if (modoAleatorio) {
            // incrementa tentativas (erros) sem limite
            tentativas = (Number(tentativas) || 0) + 1;
            // quebra o streak atual
            window.streakCurrent = 0;
            mostrarModalErro();
        } else {
            mostrarModalErroFase();
        }
    }
    // atualiza sessão e tabela ao vivo
    salvarSessaoAtual();
    if (typeof atualizarRankingAoVivo === 'function') atualizarRankingAoVivo();
}

function mostrarModalErroFase() {
    quizContainer.style.display = 'none';
    const modal = document.getElementById('modal-erro-fase');
        tentativas = 1;
        tempoInicio = Date.now();
    modal.style.display = 'flex';
    document.getElementById('btn-tentar-novamente').onclick = function() {
        modal.style.display = 'none';
        quizContainer.style.display = 'block';
    };
    document.getElementById('btn-voltar-inicio-fase').onclick = function() {
        modal.style.display = 'none';
        voltarParaInicio();
    };
}

function mostrarModalAcertoFase() {
    quizContainer.style.display = 'none';
    const modal = document.getElementById('modal-acerto-fase');
    modal.style.display = 'flex';
    document.getElementById('btn-proxima-fase').onclick = function() {
        modal.style.display = 'none';
        let proxima = window.faseAtual + 1;
        if (proxima > fases.length) {
            // finalizar e registrar no ranking
            mostrarRankingFinal();
        } else {
            iniciarFase(proxima, false);
        }
    };
    document.getElementById('btn-voltar-inicio-acerto').onclick = function() {
        modal.style.display = 'none';
        voltarParaInicio();
    };
}

function mostrarModalErro() {
    quizContainer.style.display = 'none';
    const modal = document.getElementById('modal-erro');
    modal.style.display = 'flex';
    document.getElementById('btn-voltar-inicio').onclick = function() {
        modal.style.display = 'none';
        // Reset total ao errar no modo Iniciar
        tentativas = 1;
        tempoInicio = null;
        fasesRestantes = [];
        fasesRespondidas = [];
        modoAleatorio = false;
        voltarParaInicio();
    };
}

function voltarParaInicio() {
    quizContainer.style.display = 'none';
    telaInicial.style.display = 'flex';
    modoAleatorio = false;
    fasesRestantes = [];
    fasesRespondidas = [];
    tentativas = 1;
    tempoInicio = null;
}

// Botão para voltar para seleção de fases
document.getElementById('voltar-fases').onclick = function() {
    quizContainer.style.display = 'none';
    telaInicial.style.display = 'flex';
    // conta como volta ao início
    incrementarVoltaInicio();
};


// Função para mostrar modal de nome
function mostrarModalNome() {
    // Verifica se já existe nome salvo
    let nomeSalvo = localStorage.getItem('nomeQuiz');
    if (nomeSalvo && nomeSalvo.length > 1) {
        iniciarQuizAleatorio();
        return;
    }
    const modal = document.getElementById('modal-nome');
    const input = document.getElementById('input-nome');

    // Se modal/input não existem no HTML, usar fallback com prompt
    if (!modal || !input) {
        const nome = (prompt('Digite seu nome para iniciar o quiz (mínimo 2 caracteres):') || '').trim();
        if (nome.length < 2) {
            alert('Nome inválido. Tente novamente.');
            return;
        }
        localStorage.setItem('nomeQuiz', nome);
        iniciarQuizAleatorio();
        return;
    }

    modal.style.display = 'flex';
    input.value = '';
    input.focus();
    document.getElementById('btn-confirmar-nome').onclick = function() {
        const nome = input.value.trim();
        if (nome.length < 2) {
            input.style.borderColor = '#d90429';
            input.placeholder = 'Digite um nome válido';
            input.focus();
            return;
        }
        localStorage.setItem('nomeQuiz', nome);
        modal.style.display = 'none';
        iniciarQuizAleatorio();
    };
    input.onkeydown = function(e) {
        if (e.key === 'Enter') document.getElementById('btn-confirmar-nome').click();
    };
}

/* Função genérica: pede/valida nome e executa callback após ter nome válido.
   Usa modal #modal-nome + #input-nome se existirem no HTML; caso contrário usa prompt(). */
function garantirNomeEDepois(cb) {
  const nomeSalvo = localStorage.getItem('nomeQuiz');
  if (nomeSalvo && nomeSalvo.length >= 2) {
    // inicia contadores ao usar nome já salvo
    tempoInicio = Date.now();
    tentativas = 1;
    fasesRespondidas = [];
    salvarSessaoAtual();
    cb();
    return;
  }

  const modal = document.getElementById('modal-nome');
  const input = document.getElementById('input-nome');
  const btnConfirm = document.getElementById('btn-confirmar-nome');

  if (!modal || !input || !btnConfirm) {
    (async function promptLoop() {
      let nome = (prompt('Digite seu nome para iniciar (mínimo 2 caracteres):') || '').trim();
      if (!nome) return;
      const ok = await validarESalvarNome(nome);
      if (!ok) {
        // se inválido, permite tentar novamente
        return promptLoop();
      }
      // iniciar contadores
      tempoInicio = Date.now();
      tentativas = 1;
      fasesRespondidas = [];
      salvarSessaoAtual();
      cb();
    })();
    return;
  }

  modal.style.display = 'flex';
  input.value = '';
  input.focus();

  async function confirmar() {
    const nome = input.value.trim();
    const ok = await validarESalvarNome(nome);
    if (!ok) {
      input.style.borderColor = '#d90429';
      input.placeholder = 'Nome já em uso ou inválido';
      input.focus();
      return;
    }
    // iniciar contadores
    tempoInicio = Date.now();
    tentativas = 1;
    fasesRespondidas = [];
    salvarSessaoAtual();

    cleanup();
    modal.style.display = 'none';
    cb();
  }

  function cleanup() {
    btnConfirm.removeEventListener('click', confirmar);
    input.removeEventListener('keydown', onKeyDown);
  }
  function onKeyDown(e) { if (e.key === 'Enter') confirmar(); }

  btnConfirm.addEventListener('click', confirmar);
  input.addEventListener('keydown', onKeyDown);
}

// Função para iniciar quiz aleatório após nome
function iniciarQuizAleatorio() {
    tentativas = 0; // começar em 0 para contar erros reais
    tempoInicio = Date.now();
  // reset do contador de acertos no início do modo Iniciar
  window.correctAnswers = 0;
    const nome = localStorage.getItem('nomeQuiz') || 'Anônimo';
    const stats = loadUserStats(nome);
    window.voltasInicio = stats.voltasInicio || 0;
    window.bestSeq = stats.bestSeq || 0;
    window.streakCurrent = 0; // streak atual (consecutivos no jogo atual)
    const total = fases.length;
    fasesRestantes = Array.from({length: total}, (_, i) => i + 1);
    for (let i = fasesRestantes.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [fasesRestantes[i], fasesRestantes[j]] = [fasesRestantes[j], fasesRestantes[i]];
    }
    fasesRespondidas = [];
    const primeira = fasesRestantes.shift();
    salvarSessaoAtual();
    iniciarFase(primeira, true);
}

// Botão iniciar (modo aleatório exclusivo) — garante nome antes de iniciar
const btnIniciar = document.getElementById('botao-iniciar');
if (btnIniciar) {
  btnIniciar.onclick = function() {
    garantirNomeEDepois(() => mostrarModalNome ? mostrarModalNome() : iniciarQuizAleatorio());
    // mostrarModalNome já chama iniciarQuizAleatorio() quando termina; se não existir, chamamos direto
  };
}

// Garantir que o botão iniciar inicie o modo corretamente
document.addEventListener('DOMContentLoaded', () => {
  const btnIniciar = document.getElementById('botao-iniciar');
  if (!btnIniciar) {
    console.error('botao-iniciar não encontrado no DOM');
    return;
  }

  btnIniciar.addEventListener('click', (e) => {
    e.preventDefault();
    // Se houver função de registro/boas-vindas, chama ela
    if (typeof mostrarRegistro === 'function') {
      try { mostrarRegistro(); } catch (err) { console.error(err); }
      return;
    }
    // Senão tenta iniciar o quiz aleatório
    if (typeof iniciarQuizAleatorio === 'function') {
      try { iniciarQuizAleatorio(); } catch (err) { console.error(err); alert('Erro ao iniciar o quiz. Veja o console.'); }
      return;
    }
    console.error('Função iniciarQuizAleatorio / mostrarRegistro não encontrada');
    alert('Erro interno: função iniciarQuizAleatorio não encontrada. Verifique o console.');
  });
});

// --- INÍCIO: fallback local para ranking (substitui Firebase) ---
function salvarResultadoLocal(nome, tentativasLocal, tempoLocal, seqAcertos = '-', voltasInicio = 0) {
  const chave = 'rankingLocal_v1';
  const arr = JSON.parse(localStorage.getItem(chave) || '[]');
  // acertos: número de respostas corretas no modo Iniciar (opcional)
  const acertos = Number(window.correctAnswers || 0);
  arr.push({ nome, tentativas: tentativasLocal, tempo: tempoLocal, seqAcertos, voltasInicio, acertos, data: Date.now() });
  localStorage.setItem(chave, JSON.stringify(arr));
}

async function buscarRankingLocal() {
  const chave = 'rankingLocal_v1';
  const arr = JSON.parse(localStorage.getItem(chave) || '[]');
  // Ordena por tentativas (asc) e tempo (asc)
  arr.sort((a, b) => {
    if ((a.tentativas || 0) !== (b.tentativas || 0)) return (a.tentativas || 0) - (b.tentativas || 0);
    return (a.tempo || 0) - (b.tempo || 0);
  });
  return arr;
}
// --- FIM: fallback local para ranking ---

// Salva resultado no Firestore, com fallback local em caso de erro (salva local imediatamente)
async function salvarResultadoRanking(nome, tentativasSave, tempoSave, seqAcertos = '-', voltasInicio = 0) {
  // salva local imediatamente (inclui acertos)
  const acertosSave = Number(window.correctAnswers || 0);
  salvarResultadoLocal(nome, tentativasSave, tempoSave, seqAcertos, voltasInicio, acertosSave);

  // tenta enviar ao Firestore (se falhar, já temos cópia local)
  try {
    if (db && db.collection) {
      await db.collection("ranking").add({
        nome: nome,
        tentativas: tentativasSave,
        tempo: tempoSave,
        seqAcertos: seqAcertos,
        voltasInicio: voltasInicio,
        acertos: acertosSave,
        data: firebase.firestore.FieldValue.serverTimestamp()
      });
    }
  } catch (err) {
    console.warn('Erro ao salvar no Firestore (resultado já salvo localmente):', err);
  }
}

/* { changed code } - substituir a função buscarRanking e remover a renderização duplicada */

async function buscarRanking() {
  try {
    let docs = [];
    // tenta buscar do Firestore primeiro (se inicializado)
    if (db && db.collection) {
      const snapshot = await db.collection("ranking").limit(500).get();
      docs = snapshot.docs.map(doc => {
        const d = doc.data() || {};
        return {
          nome: d.nome || d.name || 'Anônimo',
          tentativas: Number(d.tentativas ?? d.pontos ?? 0),
          tempo: Number(d.tempo ?? 0),
          seqAcertos: d.seqAcertos ?? d.sequencia ?? '-',
          voltasInicio: d.voltasInicio ?? d.volas ?? 0,
          acertos: Number(d.acertos ?? d.correctAnswers ?? 0),
          data: d.data ?? null
        };
      });
    }

    // acrescenta os registros locais (rankingLocal_v1) — mantém todos os históricos
    const localRaw = localStorage.getItem('rankingLocal_v1') || '[]';
    let localArr = [];
    try { localArr = JSON.parse(localRaw || '[]'); } catch (e) { localArr = []; }
    const localMapped = localArr.map(l => ({
      nome: l.nome || l.name || 'Anônimo',
      tentativas: Number(l.tentativas ?? 0),
      tempo: Number(l.tempo ?? 0),
      seqAcertos: l.seqAcertos ?? l.sequencia ?? '-',
      voltasInicio: l.voltasInicio ?? l.voltas ?? 0,
      acertos: Number(l.acertos ?? l.correctAnswers ?? 0),
      data: l.data ?? l.data ?? Date.now()
    }));

    // mescla Firestore + local (Firestore primeiro, depois local históricos)
    const merged = docs.concat(localMapped);

    // Se quiser ordem padrão antes de aplicar ranking por pontuação, pode ordenar aqui.
    return merged;
  } catch (err) {
    console.warn('Erro ao buscar ranking (Firestore), retornando local:', err);
    try {
      return JSON.parse(localStorage.getItem('rankingLocal_v1') || '[]').map(l => ({
        nome: l.nome || l.name || 'Anônimo',
        tentativas: Number(l.tentativas ?? 0),
        tempo: Number(l.tempo ?? 0),
        seqAcertos: l.seqAcertos ?? l.sequencia ?? '-',
        voltasInicio: l.voltasInicio ?? l.voltas ?? 0,
        data: l.data ?? Date.now()
      }));
    } catch (e) {
      return [];
    }
  }
}

// Busca ranking do Firestore, com fallback para local se der erro
async function buscarRanking() {
  try {
    // busca sem índice composto (limite para evitar muitos documentos)
    const snapshot = await db.collection("ranking").limit(200).get();
    const docs = snapshot.docs.map(doc => {
      const d = doc.data() || {};
      return {
        nome: d.nome || d.name || 'Anônimo',
        tentativas: Number(d.tentativas ?? d.pontos ?? 0),
        tempo: Number(d.tempo ?? 0),
        seqAcertos: d.seqAcertos ?? d.sequencia ?? '-',
        voltasInicio: d.voltasInicio ?? d.voltas ?? 0,
        data: d.data ?? null
      };
    });
    // ordena localmente por tentativas ASC e tempo ASC
    docs.sort((a, b) => {
      if (a.tentativas !== b.tentativas) return a.tentativas - b.tentativas;
      return a.tempo - b.tempo;
    });
    return docs;
  } catch (err) {
    console.warn('Erro ao buscar ranking (Firestore), usando local:', err);
    return await buscarRankingLocal();
  }
}

async function obterRankingSeguro() {
  try {
    // reaproveita buscarRanking (já faz fallback)
    return await buscarRanking();
  } catch (err) {
    console.warn('Erro em obterRankingSeguro, usando local:', err);
    return await buscarRankingLocal();
  }
}

async function mostrarRankingFinal() {
  const nomeJogador = localStorage.getItem('nomeQuiz') || 'Anônimo';
  const tempoTotal = Math.floor((Date.now() - tempoInicio) / 1000);
  const seqAcertos = Number(window.bestSeq || 0);
  const voltasInicio = Number(window.voltasInicio || 0);
  await salvarResultadoRanking(nomeJogador, tentativas, tempoTotal, seqAcertos, voltasInicio);

  // busca ranking e renderiza com pontuação/ordenação
  const ranking = await buscarRanking();
  // incluir sessão atual se necessário (mesma lógica de buscarRankingComSessaoAtual)
  const sessRaw = localStorage.getItem('currentSession');
  if (sessRaw) {
    try {
      const sess = JSON.parse(sessRaw);
      const existe = ranking.some(r => r.nome === sess.nome && Number(r.tempo) === Number(sess.tempo) && Number(r.tentativas) === Number(sess.tentativas));
      if (!existe) ranking.push(sess);
    } catch (e) {}
  }

  renderRankingTabela(ranking);
  const modal = document.getElementById('modal-ranking');
  if (modal) modal.style.display = 'flex';
}

/* ----- Sistema de pontuação e ordenação do ranking ----- */

/**
 * Calcula pontuação para um registro.
 * Regras (ajustáveis):
 * - seqAcertos tem peso alto (1000 por acerto);
 * - tempo menores recebem bônus: Math.max(0, 1200 - tempo) (limitado);
 * - voltas menores recebem bônus: Math.max(0, 600 - voltas*50);
 * - tentativas penalizam levemente: -tentativas*50.
 */
function calcularPontuacao(item) {
  // Regras de pontuação atualizadas pelo usuário:
  // - Cada 1 minuto (60s) passado => -1 ponto
  // - Cada nova Seq. Acertos (seqAcertos) => +2 pontos por unidade
  // - Cada Voltas Início => -1 ponto por volta
  // - Cada resposta correta no modo Iniciar => +1 ponto (contada em `acertos`)
  const seq = Number(item.seqAcertos ?? 0);
  const tempo = Number(item.tempo ?? 0);
  const voltas = Number(item.voltasInicio ?? item.voltas ?? 0);
  const acertos = Number(item.acertos ?? item.acertos ?? 0) || 0;

  const pontosSeq = 2 * seq;
  const pontosAcertos = 1 * acertos;
  const penalTempo = - Math.floor((Number.isFinite(tempo) ? Math.max(0, tempo) : 0) / 60);
  const penalVoltas = -1 * voltas;

  const score = pontosSeq + pontosAcertos + penalTempo + penalVoltas;
  return Math.round(score);
}

/**
 * Retorna emoji/badge para as primeiras posições
 */
function medalhaPorPosicao(pos) {
  if (pos === 1) return '🥇';
  if (pos === 2) return '🥈';
  if (pos === 3) return '🥉';
  return '';
}

/**
 * Renderiza ranking com cálculo de pontuação e ordenação por pontuação (desc).
 */
function renderRankingTabela(ranking) {
  const container = document.getElementById('ranking-tabela');
  if (!container) return;
  if (!ranking || ranking.length === 0) {
    container.innerHTML = '<p style="color:#fff;text-align:center;margin:24px 0">Nenhum resultado registrado ainda.</p>';
    return;
  }

  // copia e calcula score para cada item
  const withScore = ranking.map(item => {
    const clone = Object.assign({}, item);
    clone._score = calcularPontuacao(clone);
    return clone;
  });

  // ordena por score desc (maior pontuação = melhor posição)
  withScore.sort((a, b) => {
    if (b._score !== a._score) return b._score - a._score;
    // tie-breakers: menos tentativas -> menor tempo -> mais seqAcertos
    if ((a.tentativas || 0) !== (b.tentativas || 0)) return (a.tentativas || 0) - (b.tentativas || 0);
    if ((a.tempo || 0) !== (b.tempo || 0)) return (a.tempo || 0) - (b.tempo || 0);
    return (b.seqAcertos || 0) - (a.seqAcertos || 0);
  });

  // monta tabela com coluna de Pontuação
  let html = `<table style="width:100%;border-collapse:collapse;color:#fff;font-family:Inter,system-ui,Segoe UI,Arial;">
    <thead>
      <tr style="text-align:left;">
        <th style="padding:10px 8px;border-bottom:1px solid rgba(255,255,255,0.08;width:60px">Posição</th>
        <th style="padding:10px 8px;border-bottom:1px solid rgba(255,255,255,0.08;">Nome</th>
        <th style="padding:10px 8px;border-bottom:1px solid rgba(255,255,255,0.08;text-align:center">Pontuação</th>
  <th style="padding:10px 8px;border-bottom:1px solid rgba(255,255,255,0.08;text-align:center">Tempo</th>
        <th style="padding:10px 8px;border-bottom:1px solid rgba(255,255,255,0.08;text-align:center">Seq. Acertos</th>
        <th style="padding:10px 8px;border-bottom:1px solid rgba(255,255,255,0.08;text-align:center">Voltas Início</th>
        <th style="padding:10px 8px;border-bottom:1px solid rgba(255,255,255,0.08;text-align:center">Data</th>
      </tr>
    </thead>
    <tbody>`;

  withScore.forEach((item, i) => {
    const pos = i + 1;
    const medal = medalhaPorPosicao(pos);
    html += `<tr style="background:transparent">
      <td style="padding:10px 8px;border-top:1px solid rgba(255,255,255,0.04);text-align:center">${pos} ${medal}</td>
      <td style="padding:10px 8px;border-top:1px solid rgba(255,255,255,0.04)">${escapeHtml(item.nome || item.name || '')}</td>
    <td style="padding:10px 8px;border-top:1px solid rgba(255,255,255,0.04);text-align:center;font-weight:700">${escapeHtml(String(item._score ?? 0))}</td>
  <td style="padding:10px 8px;border-top:1px solid rgba(255,255,255,0.04);text-align:center">${escapeHtml(formatTempo(item.tempo ?? '-'))}</td>
      <td style="padding:10px 8px;border-top:1px solid rgba(255,255,255,0.04);text-align:center">${escapeHtml(String(item.seqAcertos ?? '-'))}</td>
      <td style="padding:10px 8px;border-top:1px solid rgba(255,255,255,0.04);text-align:center">${escapeHtml(String(item.voltasInicio ?? item.voltas ?? '-'))}</td>
      <td style="padding:10px 8px;border-top:1px solid rgba(255,255,255,0.04);text-align:center">${formatDataCampo(item.data)}</td>
    </tr>`;
  });

  html += `</tbody></table>`;
  container.innerHTML = html;
}

/* ----- Atualiza mostrarRankingFinal para usar o novo sistema de pontuação ----- */
async function mostrarRankingFinal() {
  const nomeJogador = localStorage.getItem('nomeQuiz') || 'Anônimo';
  const tempoTotal = Math.floor((Date.now() - tempoInicio) / 1000);
  const seqAcertos = Number(window.bestSeq || 0);
  const voltasInicio = Number(window.voltasInicio || 0);
  await salvarResultadoRanking(nomeJogador, tentativas, tempoTotal, seqAcertos, voltasInicio);

  // busca ranking e renderiza com pontuação/ordenação
  const ranking = await buscarRanking();
  // incluir sessão atual se necessário (mesma lógica de buscarRankingComSessaoAtual)
  const sessRaw = localStorage.getItem('currentSession');
  if (sessRaw) {
    try {
      const sess = JSON.parse(sessRaw);
      const existe = ranking.some(r => r.nome === sess.nome && Number(r.tempo) === Number(sess.tempo) && Number(r.tentativas) === Number(sess.tentativas));
      if (!existe) ranking.push(sess);
    } catch (e) {}
  }

  renderRankingTabela(ranking);
  const modal = document.getElementById('modal-ranking');
  if (modal) modal.style.display = 'flex';
}

// --- INÍCIO: handlers de ranking (seguro, sem depender de DOMContentLoaded) ---
function escapeHtml(str = '') {
  return String(str).replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
}

async function obterRankingSeguro() {
  // Tenta Firestore, cai para local se der erro
  try {
    if (!db || !db.collection) throw new Error('Firestore não inicializado');
    const snapshot = await db.collection('ranking')
      .orderBy('tentativas')
      .orderBy('tempo')
      .limit(100)
      .get();
    return snapshot.docs.map(doc => {
      const d = doc.data() || {};
      return {
        nome: d.nome || d.name || 'Anônimo',
        tentativas: d.tentativas ?? d.pontos ?? 0,
        tempo: d.tempo ?? 0,
        seqAcertos: d.seqAcertos ?? d.sequencia ?? '-',
        voltasInicio: d.voltasInicio ?? d.voltas ?? 0,
        data: d.data ?? null
      };
    });
  } catch (err) {
    console.warn('Firestore indisponível, usando ranking local:', err);
    if (typeof buscarRankingLocal === 'function') return await buscarRankingLocal();
    return [];
  }
}

function formatDataCampo(d) {
  if (!d) return '-';
  // Firestore serverTimestamp pode vir como { seconds, nanoseconds }
  if (d.seconds) return new Date(d.seconds * 1000).toLocaleString('pt-BR');
  if (d instanceof Date) return d.toLocaleString('pt-BR');
  const parsed = Date.parse(d);
  if (!isNaN(parsed)) return new Date(parsed).toLocaleString('pt-BR');
  return String(d);
}

/**
 * Formata um tempo em segundos para HH:MM:SS ou MM:SS quando horas=0.
 * Aceita número ou string numérica. Retorna '-' quando inválido.
 */
function formatTempo(segundos) {
  if (segundos === null || segundos === undefined) return '-';
  if (segundos === '-') return '-';
  const s = Number(segundos);
  if (!isFinite(s) || isNaN(s)) return '-';
  const total = Math.max(0, Math.floor(s));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = n => String(n).padStart(2, '0');
  if (hrs > 0) return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

// registra handlers imediatamente (script está no final do body)
// substitui repetição anterior por versão que também NÃO deduplica
(function initRankingHandlersDuplicateSafe() {
  const btn = document.getElementById('botao-ranking');
  const fechar = document.getElementById('fechar-ranking');
  const tabela = document.getElementById('ranking-tabela');
  if (!btn || !tabela) return;
  btn.removeEventListener && btn.removeEventListener('click', null); // safe no-op
  btn.addEventListener('click', async () => {
    tabela.innerHTML = '<p style="text-align:center;color:#fff;margin:16px 0">Carregando ranking...</p>';
    try {
      // Mostrar todos os registros, inclusive múltiplas entradas do mesmo nick
      let ranking;
      if (typeof buscarRankingComSessaoAtual === 'function') {
        ranking = await buscarRankingComSessaoAtual();
      } else if (typeof obterRankingSeguro === 'function') {
        ranking = await obterRankingSeguro();
      } else {
        ranking = await buscarRanking();
      }
      renderRankingTabela(ranking);
      const modal = document.getElementById('modal-ranking');
      if (modal) modal.style.display = 'flex';
    } catch (err) {
      console.error('Erro ao carregar ranking:', err);
      tabela.innerHTML = '<p style="color:#fff;text-align:center;">Erro ao carregar ranking.</p>';
      const modal = document.getElementById('modal-ranking');
      if (modal) modal.style.display = 'flex';
    }
  });
  if (fechar) fechar.addEventListener('click', () => {
    const modal = document.getElementById('modal-ranking');
    if (modal) modal.style.display = 'none';
  });
})();
// --- FIM: handlers de ranking ---

// --- INÍCIO: sessões em tempo real / atualização ao vivo do ranking ---
function salvarSessaoAtual() {
  const nome = localStorage.getItem('nomeQuiz') || 'Anônimo';
  const tempo = Math.floor((Date.now() - (tempoInicio || Date.now())) / 1000);
  const seqAcertos = Number(window.bestSeq || 0);
  const voltasInicio = Number(window.voltasInicio || 0);
  const acertos = Number(window.correctAnswers || 0);
  const sess = { nome, tentativas: Number(tentativas || 0), tempo: Number(tempo || 0), seqAcertos, voltasInicio, acertos, data: Date.now() };
  localStorage.setItem('currentSession', JSON.stringify(sess));
}

// Mescla ranking (do Firestore/local) com a sessão atual para exibir sem salvar duplicado no DB
async function buscarRankingComSessaoAtual() {
  const ranking = (await buscarRanking()) || [];
  const sessRaw = localStorage.getItem('currentSession');
  if (sessRaw) {
    try {
      const sess = JSON.parse(sessRaw);
      // evita duplicar se já existir um registro idêntico (mesmo nome, tempo e tentativas)
      const existe = ranking.some(r => r.nome === sess.nome && Number(r.tempo) === Number(sess.tempo) && Number(r.tentativas) === Number(sess.tentativas));
      if (!existe) {
        // insere sessão atual para visualização imediata
        ranking.push(sess);
      }
    } catch (e) { /* ignora se JSON inválido */ }
  }
  // ordena por tentativas ASC e tempo ASC
  ranking.sort((a, b) => {
    const ta = Number(a.tentativas || 0), tb = Number(b.tentativas || 0);
    if (ta !== tb) return ta - tb;
    return (Number(a.tempo || 0) - Number(b.tempo || 0));
  });
  return ranking;
}

// Atualiza o DOM da tabela usando a mescla (usado ao abrir modal ou após mudanças)
async function atualizarRankingAoVivo() {
  const merged = await buscarRankingComSessaoAtual();
  renderRankingTabela(merged);
}

// Gatilhos: ao iniciar o quiz, ao responder e ao finalizar
const botaoIniciarOriginal = document.getElementById('botao-iniciar');
if (botaoIniciarOriginal) {
  // substitui handler para garantir que a sessão comece registrada
  botaoIniciarOriginal.addEventListener('click', (e) => {
    e.preventDefault();
    garantirNomeEDepois(() => {
      // inicia tempo e estados já existentes
      tempoInicio = Date.now();
      tentativas = 1;
      fasesRespondidas = [];
      salvarSessaoAtual();
      // inicia quiz aleatório (ou o fluxo original)
      if (typeof iniciarQuizAleatorio === 'function') iniciarQuizAleatorio();
      // atualiza a tabela caso o modal esteja aberto
      atualizarRankingAoVivo();
    });
  });
}

// Chame salvarSessaoAtual() e atualizarRankingAoVivo() sempre que o estado do jogador mudar:
// Aqui adicionamos chamadas em pontos já existentes: checarResposta e mostrarRankingFinal.
// (Se já houver checagens nesses locais, apenas verifique que as chamadas não duplicam.)
const _checarRespostaOriginal = checarResposta;
checarResposta = function(indice, correta) {
  // chama função original para manter comportamento
  _checarRespostaOriginal(indice, correta);
  // atualiza estado de sessão e ranking ao vivo
  salvarSessaoAtual();
  atualizarRankingAoVivo();
};

// quando finalizar, salva o resultado final (já existia) e força atualização
const _mostrarRankingFinalOriginal = typeof mostrarRankingFinal === 'function' ? mostrarRankingFinal : null;
mostrarRankingFinal = async function() {
  // chama a versão original (que salva no Firestore/local)
  if (_mostrarRankingFinalOriginal) await _mostrarRankingFinalOriginal();

  // mostra modal de parabéns com botão Continuar
  try {
    const nomeJogador = localStorage.getItem('nomeQuiz') || 'Jogador';
    showCongratulationsModal(nomeJogador);
  } catch (e) { /* ignore */ }

  // marca como completado e desbloqueia botões (mantém comportamento existente)
  try {
    localStorage.setItem('fasesUnlocked', '1');
    setPhaseButtonsLocked(false);
  } catch (e) { /* ignora */ }

  // garante que sessão atual esteja salva e ranking atualizado
  try {
    if (typeof salvarSessaoAtual === 'function') salvarSessaoAtual();
    if (typeof atualizarRankingAoVivo === 'function') await atualizarRankingAoVivo();
  } catch (e) { /* ignora */ }
};
// --- FIM: sessões em tempo real / atualização ao vivo do ranking ---

// Modal de parabéns com botão "Continuar"
function showCongratulationsModal(nome) {
  // evita duplicar
  if (document.getElementById('congrats-modal')) return;

  const modal = document.createElement('div');
  modal.id = 'congrats-modal';
  modal.style.cssText = [
    'position:fixed',
    'inset:0',
    'display:flex',
    'align-items:center',
    'justify-content:center',
    'background:rgba(0,0,0,0.6)',
    'z-index:1100'
  ].join(';');

  const box = document.createElement('div');
  box.style.cssText = [
    'background:linear-gradient(180deg,#08121a 0%,#06202a 100%)',
    'padding:24px',
    'border-radius:14px',
    'box-shadow:0 12px 40px rgba(2,6,23,0.6)',
    'max-width:760px',
    'width:90%',
    'color:#fff',
    'text-align:center',
    'font-family:Inter,system-ui,Arial'
  ].join(';');

  const title = document.createElement('h2');
  title.textContent = `🎉 Parabéns, ${escapeHtml(nome)}!`;
  title.style.cssText = 'margin:0 0 8px;font-size:20px;font-weight:800;color:#fff';

  const subtitle = document.createElement('p');
  subtitle.innerHTML = 'Você completou o modo <strong>Iniciar</strong>. Seus resultados foram registrados.';
  subtitle.style.cssText = 'margin:0 0 18px;color:rgba(255,255,255,0.9)';

  const buttonsRow = document.createElement('div');
  buttonsRow.style.cssText = 'display:flex;gap:10px;justify-content:center;align-items:center;margin-top:8px';

  const btnContinuar = document.createElement('button');
  btnContinuar.textContent = 'Continuar';
  btnContinuar.style.cssText = [
    'background:linear-gradient(90deg,#10b981,#06b6d4)',
    'border:none',
    'color:#062a2f',
    'padding:10px 16px',
    'border-radius:10px',
    'font-weight:700',
    'cursor:pointer'
  ].join(';');

  const btnFechar = document.createElement('button');
  btnFechar.textContent = 'Fechar';
  btnFechar.style.cssText = [
    'background:transparent',
    'border:1px solid rgba(255,255,255,0.08)',
    'color:#fff',
    'padding:8px 12px',
    'border-radius:8px',
    'cursor:pointer'
  ].join(';');

  buttonsRow.appendChild(btnContinuar);
  buttonsRow.appendChild(btnFechar);
  box.appendChild(title);
  box.appendChild(subtitle);
  box.appendChild(buttonsRow);
  modal.appendChild(box);
  document.body.appendChild(modal);

  function fecharModal() {
    modal.remove();
  }

  btnFechar.addEventListener('click', () => {
    fecharModal();
  });

  btnContinuar.addEventListener('click', async () => {
    try {
      // atualiza ranking (mescla sessão atual) e abre modal de ranking
      if (typeof salvarSessaoAtual === 'function') salvarSessaoAtual();
      if (typeof atualizarRankingAoVivo === 'function') await atualizarRankingAoVivo();
      const rankingModal = document.getElementById('modal-ranking');
      if (rankingModal) rankingModal.style.display = 'flex';
    } catch (e) {
      console.error('Erro ao abrir ranking:', e);
    } finally {
      fecharModal();
    }
  });

  // fechar clicando fora da caixa
  modal.addEventListener('click', (ev) => {
    if (ev.target === modal) fecharModal();
  });
}

/* ----- Contagem de "Voltas Início" e integração com a tabela de ranking ----- */

function getUsuarioAtual() {
    let nome = localStorage.getItem('usuarioNome');
    if (!nome) {
        nome = prompt('Digite seu nome para o ranking:') || 'Jogador';
        localStorage.setItem('usuarioNome', nome);
    }
    return nome;
}

function carregarRankingLocal() {
    try {
        return JSON.parse(localStorage.getItem('ranking')) || [];
    } catch (e) {
        return [];
    }
}

function salvarRankingLocal(ranking) {
    localStorage.setItem('ranking', JSON.stringify(ranking));
}

/**
 * Incrementa o contador de "voltas" do usuário atual e atualiza a tabela.
 */
function incrementarVoltaInicio() {
    const nome = getUsuarioAtual();
    const ranking = carregarRankingLocal();
    let user = ranking.find(u => u.name === nome);
    if (!user) {
        user = { name: nome, score: 0, voltas: 0 };
        ranking.push(user);
    }
    user.voltas = (user.voltas || 0) + 1;
    salvarRankingLocal(ranking);
    // Atualiza tabela se estiver aberta
    renderRankingTable(ranking, nome);
}

/**
 * Renderiza a tabela de ranking dentro de #ranking-tabela.
 * ranking: array de { name: string, score: number, voltas: number }
 * highlightedNames: string ou array de strings com nomes a destacar
 */
function renderRankingTable(ranking = [], highlightedNames = []) {
    const container = document.getElementById('ranking-tabela');
    if (!container) return;
    if (!Array.isArray(highlightedNames)) highlightedNames = [highlightedNames];

    const table = document.createElement('table');
    table.className = 'ranking-table';

    const thead = document.createElement('thead');
    thead.innerHTML = `<tr><th>#</th><th>Nome</th><th>Pontos</th><th>Voltas Início</th></tr>`;
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    ranking.forEach((item, idx) => {
        const tr = document.createElement('tr');

        const tdPos = document.createElement('td');
        tdPos.textContent = (idx + 1).toString();

        const tdNome = document.createElement('td');
        tdNome.textContent = item.name ?? '';

        // se o nome estiver na lista de destaque, aplica classe e badge
        if (highlightedNames.some(n => n === item.name)) {
            tdNome.classList.add('destaque-vermelho');
            const badge = document.createElement('span');
            badge.className = 'badge-vermelha';
            badge.textContent = 'Você';
            tdNome.prepend(badge);
        }

        const tdScore = document.createElement('td');
        tdScore.textContent = (item.score ?? 0).toString();

        const tdVoltas = document.createElement('td');
        tdVoltas.textContent = (item.voltas ?? 0).toString();

        tr.appendChild(tdPos);
        tr.appendChild(tdNome);
        tr.appendChild(tdScore);
        tr.appendChild(tdVoltas);
        tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    container.innerHTML = '';
    container.appendChild(table);
}

/* Liga os botões "voltar" para incrementar a contagem */
document.addEventListener('DOMContentLoaded', () => {
    const ids = ['btn-voltar-inicio', 'btn-voltar-inicio-fase', 'btn-voltar-inicio-acerto', 'voltar-fases'];
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', incrementarVoltaInicio);
    });

    // Ao abrir o modal de ranking, carrega e exibe o ranking com destaque para o usuário atual
    const botaoRanking = document.getElementById('botao-ranking');
    if (botaoRanking) {
        botaoRanking.addEventListener('click', () => {
            const ranking = carregarRankingLocal();
            const usuario = getUsuarioAtual();
            renderRankingTable(ranking, usuario);
            const modal = document.getElementById('modal-ranking');
            if (modal) modal.style.display = 'flex';
        });
    }

    // Botão fechar ranking (se existir)
    const fecharRanking = document.getElementById('fechar-ranking');
    if (fecharRanking) {
        fecharRanking.addEventListener('click', () => {
            const modal = document.getElementById('modal-ranking');
            if (modal) modal.style.display = 'none';
        });
    }
});

/* ----- Novo: funções para armazenar stats por usuário (voltas + melhor sequência) ----- */
function loadUserStats(nome) {
  const key = 'userStats_v1';
  try {
    const all = JSON.parse(localStorage.getItem(key) || '{}');
    return all[nome] || { voltasInicio: 0, bestSeq: 0 };
  } catch (e) { return { voltasInicio: 0, bestSeq: 0 }; }
}
function saveUserStats(nome, stats) {
  const key = 'userStats_v1';
  let all = {};
  try { all = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { all = {}; }
  all[nome] = Object.assign({}, all[nome] || { voltasInicio: 0, bestSeq: 0 }, stats);
  localStorage.setItem(key, JSON.stringify(all));
  // atualiza variáveis de sessão
  window.voltasInicio = all[nome].voltasInicio || 0;
  window.bestSeq = all[nome].bestSeq || 0;
}

/* Ajuste: iniciarQuizAleatorio - inicializa contadores corretamente e carrega stats do usuário */
function iniciarQuizAleatorio() {
    tentativas = 0; // começar em 0 para contar erros reais
    tempoInicio = Date.now();
    const nome = localStorage.getItem('nomeQuiz') || 'Anônimo';
    const stats = loadUserStats(nome);
    window.voltasInicio = stats.voltasInicio || 0;
    window.bestSeq = stats.bestSeq || 0;
    window.streakCurrent = 0; // streak atual (consecutivos no jogo atual)
    const total = fases.length;
    fasesRestantes = Array.from({length: total}, (_, i) => i + 1);
    for (let i = fasesRestantes.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [fasesRestantes[i], fasesRestantes[j]] = [fasesRestantes[j], fasesRestantes[i]];
    }
    fasesRespondidas = [];
    const primeira = fasesRestantes.shift();
    salvarSessaoAtual();
    iniciarFase(primeira, true);
}

/* Substitui checarResposta para contar tentativas de erro continuamente e gerenciar streaks */
function checarResposta(indice, correta) {
    if (indice === correta) {
        if (modoAleatorio) {
            fasesRespondidas.push(window.faseAtual);
            // atualiza streak atual e recorde
            window.streakCurrent = (window.streakCurrent || 0) + 1;
            if ((window.bestSeq || 0) < window.streakCurrent) {
                window.bestSeq = window.streakCurrent;
                const nome = localStorage.getItem('nomeQuiz') || getUsuarioAtual();
                saveUserStats(nome, { bestSeq: window.bestSeq });
            }
            // próxima fase ou fim
            if (fasesRestantes.length > 0) {
                const proxima = fasesRestantes.shift();
                iniciarFase(proxima, true);
            } else {
                // Ganhou!
                mostrarRankingFinal();
            }
        } else {
            mostrarModalAcertoFase();
        }
    } else {
        if (modoAleatorio) {
            // incrementa tentativas (erros) sem limite
            tentativas = (Number(tentativas) || 0) + 1;
            // quebra o streak atual
            window.streakCurrent = 0;
            mostrarModalErro();
        } else {
            mostrarModalErroFase();
        }
    }
    // atualiza sessão e tabela ao vivo
    salvarSessaoAtual();
    if (typeof atualizarRankingAoVivo === 'function') atualizarRankingAoVivo();
}

/* Ajuste: incrementarVoltaInicio agora atualiza stats por usuário e sessão */
function incrementarVoltaInicio() {
    const nome = localStorage.getItem('nomeQuiz') || getUsuarioAtual();
    // atualiza estatísticas por usuário
    const stats = loadUserStats(nome);
    stats.voltasInicio = (stats.voltasInicio || 0) + 1;
    saveUserStats(nome, stats);
    // atualiza sessão atual e tabela
    salvarSessaoAtual();
    if (typeof atualizarRankingAoVivo === 'function') atualizarRankingAoVivo();
}

/* Ajuste: salvarSessaoAtual inclui voltasInicio e melhor sequência (bestSeq) */
function salvarSessaoAtual() {
  const nome = localStorage.getItem('nomeQuiz') || 'Anônimo';
  const tempo = Math.floor((Date.now() - (tempoInicio || Date.now())) / 1000);
  const seqAcertos = Number(window.bestSeq || 0);
  const voltasInicio = Number(window.voltasInicio || 0);
  const sess = { nome, tentativas: Number(tentativas || 0), tempo: Number(tempo || 0), seqAcertos, voltasInicio, data: Date.now() };
  localStorage.setItem('currentSession', JSON.stringify(sess));
}

/* Ajuste: salvarResultadoLocal agora grava seqAcertos e voltasInicio */
function salvarResultadoLocal(nome, tentativasLocal, tempoLocal, seqAcertos = '-', voltasInicio = 0) {
  const chave = 'rankingLocal_v1';
  const arr = JSON.parse(localStorage.getItem(chave) || '[]');
  arr.push({ nome, tentativas: tentativasLocal, tempo: tempoLocal, seqAcertos, voltasInicio, data: Date.now() });
  localStorage.setItem(chave, JSON.stringify(arr));
}

/* Ajuste: mostrarRankingFinal envia seqAcertos e voltasInicio ao salvar */
async function mostrarRankingFinal() {
  const nomeJogador = localStorage.getItem('nomeQuiz') || 'Anônimo';
  const tempoTotal = Math.floor((Date.now() - tempoInicio) / 1000);
  const seqAcertos = Number(window.bestSeq || 0);
  const voltasInicio = Number(window.voltasInicio || 0);
  await salvarResultadoRanking(nomeJogador, tentativas, tempoTotal, seqAcertos, voltasInicio);

  // busca ranking e renderiza com pontuação/ordenação
  const ranking = await buscarRanking();
  // incluir sessão atual se necessário (mesma lógica de buscarRankingComSessaoAtual)
  const sessRaw = localStorage.getItem('currentSession');
  if (sessRaw) {
    try {
      const sess = JSON.parse(sessRaw);
      const existe = ranking.some(r => r.nome === sess.nome && Number(r.tempo) === Number(sess.tempo) && Number(r.tentativas) === Number(sess.tentativas));
      if (!existe) ranking.push(sess);
    } catch (e) {}
  }

  renderRankingTabela(ranking);
  const modal = document.getElementById('modal-ranking');
  if (modal) modal.style.display = 'flex';
}

/* ----- Validação de nomes únicos e limpeza de duplicados ----- */

/**
 * Normaliza nome para comparação (trim + caixa baixa).
 */
function normalizeName(n) {
  try { return String(n || '').trim().toLowerCase(); } catch(e){ return ''; }
}

/**
 * Verifica se um nome já existe no ranking (Firestore/local/estatísticas).
 * Retorna Promise<boolean> (true = disponível).
 */
async function isNomeDisponivel(nome) {
  const n = normalizeName(nome);
  if (!n) return false;

  // verifica userStats locais
  try {
    const statsRaw = localStorage.getItem('userStats_v1');
    if (statsRaw) {
      const all = JSON.parse(statsRaw || '{}');
      for (const key of Object.keys(all)) {
        if (normalizeName(key) === n) return false;
      }
    }
  } catch (e) { /* ignora */ }

  // verifica ranking local
  try {
    const chave = 'rankingLocal_v1';
    const arr = JSON.parse(localStorage.getItem(chave) || '[]');
    if (arr.some(r => normalizeName(r.nome || r.name) === n)) return false;
  } catch (e) { /* ignora */ }

  // verifica Firestore (via obterRankingSeguro que já faz fallback)
  try {
    if (typeof obterRankingSeguro === 'function') {
      const remote = await obterRankingSeguro();
      if (Array.isArray(remote) && remote.some(r => normalizeName(r.nome || r.name) === n)) return false;
    }
  } catch (e) { /* ignora */ }

  return true;
}

/**
 * Tenta validar e salvar o nome do jogador. Retorna Promise<boolean>.
 * Mostra alert quando inválido/duplicado.
 */
async function validarESalvarNome(nome) {
  const clean = String(nome || '').trim();
  if (clean.length < 2) {
    alert('Nome inválido. Digite pelo menos 2 caracteres.');
    return false;
  }
  const disponivel = await isNomeDisponivel(clean);
  if (!disponivel) {
    alert('Esse nome já está sendo usado. Escolha outro nick.');
    return false;
  }
  localStorage.setItem('nomeQuiz', clean);
  return true;
}

/**
 * Remove entradas duplicadas do ranking local ('rankingLocal_v1').
 * Mantém a "melhor" entrada por nome (menor tentativas, menor tempo, maior seqAcertos).
 */
function deduplicateRankingLocal() {
  try {
    const key = 'rankingLocal_v1';
    const arr = JSON.parse(localStorage.getItem(key) || '[]');
    const map = new Map();
    function better(a, b) {
      // escolhe a melhor entrada: menos tentativas -> menor tempo -> maior seqAcertos
      const ta = Number(a.tentativas || 0), tb = Number(b.tentativas || 0);
      if (ta !== tb) return ta < tb ? a : b;
      const sa = Number(a.tempo || 0), sb = Number(b.tempo || 0);
      if (sa !== sb) return sa < sb ? a : b;
      const qa = Number(a.seqAcertos || 0), qb = Number(b.seqAcertos || 0);
      if (qa !== qb) return qa > qb ? a : b;
      return a;
    }
    arr.forEach(item => {
      const keyName = normalizeName(item.nome || item.name || '');
      if (!keyName) return;
      if (!map.has(keyName)) map.set(keyName, item);
      else map.set(keyName, better(map.get(keyName), item));
    });
    const dedup = Array.from(map.values());
    localStorage.setItem(key, JSON.stringify(dedup));
    return dedup;
  } catch (e) {
    return [];
  }
}

/**
 * Dedup/normalize a lista passada (usado antes de renderizar a tabela).
 * Retorna array deduplicado mantendo melhor registro por nome.
 */
function deduplicateArrayByName(arr = []) {
  const map = new Map();
  function better(a, b) {
    const ta = Number(a.tentativas || 0), tb = Number(b.tentativas || 0);
    if (ta !== tb) return ta < tb ? a : b;
    const sa = Number(a.tempo || 0), sb = Number(b.tempo || 0);
    if (sa !== sb) return sa < sb ? a : b;
    const qa = Number(a.seqAcertos || 0), qb = Number(b.seqAcertos || 0);
    if (qa !== qb) return qa > qb ? a : b;
    return a;
  }
  arr.forEach(item => {
    const keyName = normalizeName(item.nome || item.name || '');
    if (!keyName) return;
    if (!map.has(keyName)) map.set(keyName, item);
    else map.set(keyName, better(map.get(keyName), item));
  });
  return Array.from(map.values());
}

/* ----- Atualizações nas funções que pedem nome (mesclar com o fluxo existente) ----- */

function garantirNomeEDepois(cb) {
  const nomeSalvo = localStorage.getItem('nomeQuiz');
  if (nomeSalvo && nomeSalvo.length >= 2) {
    // inicia contadores ao usar nome já salvo
    tempoInicio = Date.now();
    tentativas = 1;
    fasesRespondidas = [];
    salvarSessaoAtual();
    cb();
    return;
  }

  const modal = document.getElementById('modal-nome');
  const input = document.getElementById('input-nome');
  const btnConfirm = document.getElementById('btn-confirmar-nome');

  if (!modal || !input || !btnConfirm) {
    (async function promptLoop() {
      let nome = (prompt('Digite seu nome para iniciar (mínimo 2 caracteres):') || '').trim();
      if (!nome) return;
      const ok = await validarESalvarNome(nome);
      if (!ok) {
        // se inválido, permite tentar novamente
        return promptLoop();
      }
      // iniciar contadores
      tempoInicio = Date.now();
      tentativas = 1;
      fasesRespondidas = [];
      salvarSessaoAtual();
      cb();
    })();
    return;
  }

  modal.style.display = 'flex';
  input.value = '';
  input.focus();

  async function confirmar() {
    const nome = input.value.trim();
    const ok = await validarESalvarNome(nome);
    if (!ok) {
      input.style.borderColor = '#d90429';
      input.placeholder = 'Nome já em uso ou inválido';
      input.focus();
      return;
    }
    // iniciar contadores
    tempoInicio = Date.now();
    tentativas = 1;
    fasesRespondidas = [];
    salvarSessaoAtual();

    cleanup();
    modal.style.display = 'none';
    cb();
  }

  function cleanup() {
    btnConfirm.removeEventListener('click', confirmar);
    input.removeEventListener('keydown', onKeyDown);
  }
  function onKeyDown(e) { if (e.key === 'Enter') confirmar(); }

  btnConfirm.addEventListener('click', confirmar);
  input.addEventListener('keydown', onKeyDown);
}

// Ao abrir ranking, mantemos TODOS os registros (não removemos/agrupamos duplicados antigos)
(function initRankingHandlers() {
  const btn = document.getElementById('botao-ranking');
  const fechar = document.getElementById('fechar-ranking');
  const tabela = document.getElementById('ranking-tabela');
  if (!btn || !tabela) {
    console.warn('Elemento #botao-ranking ou #ranking-tabela não encontrado no DOM');
    return;
  }
  btn.addEventListener('click', async () => {
    tabela.innerHTML = '<p style="text-align:center;color:#fff;margin:16px 0">Carregando ranking...</p>';
    try {
      // NÃO deduplicamos aqui — queremos mostrar todos os resultados históricos
      let ranking;
      if (typeof buscarRankingComSessaoAtual === 'function') {
        ranking = await buscarRankingComSessaoAtual();
      } else if (typeof obterRankingSeguro === 'function') {
        ranking = await obterRankingSeguro();
      } else {
        ranking = await buscarRanking();
      }
      // renderiza tudo (sem remover repetidos)
      renderRankingTabela(ranking);
      const modal = document.getElementById('modal-ranking');
      if (modal) modal.style.display = 'flex';
    } catch (err) {
      console.error('Erro ao carregar ranking:', err);
      tabela.innerHTML = '<p style="color:#fff;text-align:center;">Erro ao carregar ranking.</p>';
      const modal = document.getElementById('modal-ranking');
      if (modal) modal.style.display = 'flex';
    }
  });
  if (fechar) fechar.addEventListener('click', () => {
    const modal = document.getElementById('modal-ranking');
    if (modal) modal.style.display = 'none';
  });
})();
// --- FIM: handlers de ranking ---
