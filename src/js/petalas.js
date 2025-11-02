// Efeito de pétalas de rosas caindo horizontalmente
// Use uma imagem de pétala em src/imagens/petala-rosa.png
// Efeito de pétalas de bordo usando emoji 🍁

// Função para criar pétalas
function criarPetalas() {
    const container = document.getElementById('petalas-container');
    container.innerHTML = '';
    const largura = window.innerWidth;
    const altura = window.innerHeight;
    const totalPetalas = 10;
    for (let i = 0; i < totalPetalas; i++) {
        const petala = document.createElement('div');
        petala.className = 'petala';
        petala.textContent = '🧪';
        petala.style.fontSize = (28 + Math.random() * 18) + 'px';
        petala.style.top = Math.random() * (altura - 40) + 'px';
        petala.style.left = (-40 - Math.random() * 100) + 'px';
        const duracao = 10 + Math.random() * 8;
        const atraso = Math.random() * 8;
        petala.style.animation = `petala-horizontal ${duracao}s linear ${atraso}s infinite`;
        const escala = 0.7 + Math.random() * 0.7;
        petala.style.transform = `scale(${escala})`;
        container.appendChild(petala);
    }
}

// Inicializa pétalas só na tela inicial
window.addEventListener('DOMContentLoaded', () => {
    criarPetalas();
});

// Permite controle externo para mostrar/ocultar pétalas
window.criarPetalas = criarPetalas;
window.removerPetalas = function() {
    document.getElementById('petalas-container').innerHTML = '';
};

// ...código existente...
