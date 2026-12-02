// Elementos reutilizados pelas ações da página.
const campoLetra = document.getElementById("campo-letra");
const campoNumero = document.getElementById("campo-numero");
const botaoMagia = document.getElementById("botao-magia");
const modalMagia = document.getElementById("modal-magia");
const botaoFecharModal = document.getElementById("fechar-modal-magia");

function iniciarTruqueMagico() {
    const quantidadeMovimentos = Number(campoNumero.value);
    if (!Number.isInteger(quantidadeMovimentos) || quantidadeMovimentos <= 0) return;

    let movimentosRealizados = 0;
    // Cada intervalo faz um movimento; no fim, o temporizador é parado.
    const intervaloMovimentos = setInterval(() => {
        campoLetra.style.textIndent = `${gerarPosicaoAleatoria(campoLetra.offsetWidth)}px`;
        movimentosRealizados++;

        if (movimentosRealizados >= quantidadeMovimentos) {
            clearInterval(intervaloMovimentos);
            abrirModalMagia();
        }
    }, 1500);
}

function gerarPosicaoAleatoria(larguraCampo) {
    return Math.random() * larguraCampo;
}

function limparCampos() {
    campoLetra.value = '';
    campoNumero.value = '';
}

function abrirModalMagia() {
    modalMagia.hidden = false;
    botaoFecharModal.focus();
}

function fecharModalMagia() {
    modalMagia.hidden = true;
    // Os campos só são limpos depois de o utilizador fechar o resultado.
    limparCampos();
    botaoMagia.focus();
}

botaoMagia.addEventListener("click", iniciarTruqueMagico);
document.getElementById("botao-resetar").addEventListener("click", limparCampos);
botaoFecharModal.addEventListener("click", fecharModalMagia);
modalMagia.addEventListener("click", event => {
    if (event.target === modalMagia) {
        fecharModalMagia();
    }
});
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !modalMagia.hidden) {
        fecharModalMagia();
    }
});
  