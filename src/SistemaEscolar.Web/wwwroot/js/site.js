const appShell = document.getElementById("appShell");
const sidebarToggle = document.getElementById("sidebarToggle");
const appOverlay = document.getElementById("appOverlay");
const SIDEBAR_COLLAPSED_KEY = "se.sidebarCollapsed";

if (appShell && sidebarToggle && appOverlay) {
  const closeSidebar = () => appShell.classList.remove("sidebar-open");
  const menuLinks = document.querySelectorAll(".sidebar-link");

  const setDesktopCollapsed = (collapsed) => {
    appShell.classList.toggle("sidebar-collapsed", collapsed);
    sidebarToggle.setAttribute("aria-expanded", (!collapsed).toString());
    sidebarToggle.setAttribute(
      "aria-label",
      collapsed ? "Exibir menu lateral" : "Ocultar menu lateral",
    );
  };

  try {
    setDesktopCollapsed(localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true");
  } catch {
    setDesktopCollapsed(false);
  }

  sidebarToggle.addEventListener("click", () => {
    if (window.innerWidth >= 992) {
      const collapsed = !appShell.classList.contains("sidebar-collapsed");
      setDesktopCollapsed(collapsed);
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed.toString());
      } catch {
        // Ignora falhas de armazenamento local.
      }
      return;
    }

    appShell.classList.toggle("sidebar-open");
  });

  menuLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (window.innerWidth < 992) {
        closeSidebar();
      }
    });
  });

  appOverlay.addEventListener("click", closeSidebar);

  window.addEventListener("resize", () => {
    if (window.innerWidth >= 992) {
      closeSidebar();
    }
  });
}

document.querySelectorAll("tr.row-clicavel").forEach((row) => {
  row.addEventListener("click", (event) => {
    if (event.target.closest(".actions-cell")) {
      return;
    }

    const destino = row.dataset.href;
    if (destino) {
      window.location.href = destino;
      return;
    }

    const editSelector = row.dataset.editTrigger;
    if (editSelector) {
      row.querySelector(editSelector)?.click();
    }
  });
});

const systemFeedbackModalElement = document.getElementById(
  "systemFeedbackModal",
);
const systemFeedbackModalLabel = document.getElementById(
  "systemFeedbackModalLabel",
);
const systemFeedbackModalMessage = document.getElementById(
  "systemFeedbackModalMessage",
);

if (
  systemFeedbackModalElement &&
  systemFeedbackModalLabel &&
  systemFeedbackModalMessage &&
  window.bootstrap
) {
  const feedbackSuccess = document.body.dataset.flashSuccess;
  const feedbackError = document.body.dataset.flashError;

  if (feedbackSuccess || feedbackError) {
    const feedbackModal = new window.bootstrap.Modal(
      systemFeedbackModalElement,
    );

    if (feedbackError) {
      systemFeedbackModalLabel.textContent = "Falha na ação";
      systemFeedbackModalMessage.textContent = feedbackError;
    } else {
      systemFeedbackModalLabel.textContent = "Ação concluída";
      systemFeedbackModalMessage.textContent = feedbackSuccess;
    }

    feedbackModal.show();
  }
}

document.querySelectorAll("[data-cpf-mask]").forEach((input) => {
  const formatCpf = (digits) => {
    if (digits.length > 9) {
      return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
    }
    if (digits.length > 6) {
      return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    }
    if (digits.length > 3) {
      return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    }
    return digits;
  };

  input.setAttribute("inputmode", "numeric");
  input.setAttribute("maxlength", "14");
  input.addEventListener("input", () => {
    const digits = input.value.replace(/\D/g, "").slice(0, 11);
    input.value = formatCpf(digits);
  });
});

document.querySelectorAll("[data-password-toggle]").forEach((button) => {
  const input = document.getElementById(button.dataset.passwordToggle);
  if (!input) {
    return;
  }

  button.addEventListener("click", () => {
    const showing = input.type === "text";
    input.type = showing ? "password" : "text";
    button.classList.toggle("is-showing", !showing);
    button.setAttribute("aria-label", showing ? "Mostrar senha" : "Ocultar senha");
  });
});

document.querySelectorAll("[data-password-rules]").forEach((rulesList) => {
  const input = document.getElementById(rulesList.dataset.passwordRules);
  if (!input) {
    return;
  }

  const ruleLength = rulesList.querySelector('[data-rule="length"]');
  const ruleLetter = rulesList.querySelector('[data-rule="letter"]');
  const ruleDigit = rulesList.querySelector('[data-rule="digit"]');

  const validate = () => {
    const value = input.value;
    ruleLength?.classList.toggle("valid", value.length >= 8);
    ruleLetter?.classList.toggle("valid", /[a-zA-Z]/.test(value));
    ruleDigit?.classList.toggle("valid", /[0-9]/.test(value));
  };

  input.addEventListener("input", validate);
  validate();
});

// Multi-select com chips: transforma um <select multiple data-chip-select> num campo com os itens
// selecionados exibidos como chips removíveis e um painel de busca/seleção, sem mudar o que é
// enviado no formulário (o <select> original continua existindo, só fica visualmente oculto).
function initChipSelect(select) {
  if (select.dataset.chipSelectInit === "true") {
    return;
  }
  select.dataset.chipSelectInit = "true";

  const wrapper = document.createElement("div");
  wrapper.className = "chip-select";
  select.insertAdjacentElement("beforebegin", wrapper);

  const control = document.createElement("div");
  control.className = "chip-select-control";

  const chipsArea = document.createElement("div");
  chipsArea.className = "chip-select-chips";

  const searchInput = document.createElement("input");
  searchInput.type = "text";
  searchInput.className = "chip-select-search";
  searchInput.autocomplete = "off";

  control.appendChild(chipsArea);
  control.appendChild(searchInput);

  const panel = document.createElement("div");
  panel.className = "chip-select-panel";
  panel.hidden = true;

  wrapper.appendChild(control);
  wrapper.appendChild(panel);
  wrapper.appendChild(select);
  select.classList.add("chip-select-native");

  const options = () => Array.from(select.options);

  const toggleOption = (opt) => {
    opt.selected = !opt.selected;
    select.dispatchEvent(new Event("change", { bubbles: true }));
    searchInput.focus();
  };

  const renderPanel = (filtro) => {
    panel.innerHTML = "";
    const termo = (filtro || "").trim().toLowerCase();
    let algumVisivel = false;

    options().forEach((opt) => {
      if (termo && !opt.text.toLowerCase().includes(termo)) {
        return;
      }
      algumVisivel = true;

      const item = document.createElement("button");
      item.type = "button";
      item.className = "chip-select-item" + (opt.selected ? " is-selected" : "");
      item.textContent = opt.text;
      item.addEventListener("click", () => toggleOption(opt));
      panel.appendChild(item);
    });

    if (!algumVisivel) {
      const vazio = document.createElement("div");
      vazio.className = "chip-select-empty";
      vazio.textContent = "Nenhum resultado.";
      panel.appendChild(vazio);
    }
  };

  const renderChips = () => {
    chipsArea.innerHTML = "";
    const selecionados = options().filter((opt) => opt.selected);

    selecionados.forEach((opt) => {
      const chip = document.createElement("span");
      chip.className = "chip-select-chip";

      const label = document.createElement("span");
      label.textContent = opt.text;

      const remover = document.createElement("button");
      remover.type = "button";
      remover.className = "chip-select-remove";
      remover.setAttribute("aria-label", `Remover ${opt.text}`);
      remover.textContent = "×";
      remover.addEventListener("click", (evento) => {
        evento.stopPropagation();
        toggleOption(opt);
      });

      chip.appendChild(label);
      chip.appendChild(remover);
      chipsArea.appendChild(chip);
    });

    searchInput.placeholder = selecionados.length ? "" : (select.dataset.chipPlaceholder || "Selecione...");
  };

  const render = () => {
    renderChips();
    renderPanel(searchInput.value);
  };

  const abrirPainel = () => {
    panel.hidden = false;
    wrapper.classList.add("is-open");
    renderPanel(searchInput.value);
  };

  const fecharPainel = () => {
    panel.hidden = true;
    wrapper.classList.remove("is-open");
    searchInput.value = "";
    renderPanel("");
  };

  control.addEventListener("click", () => {
    searchInput.focus();
    abrirPainel();
  });

  searchInput.addEventListener("focus", abrirPainel);
  searchInput.addEventListener("input", () => renderPanel(searchInput.value));
  searchInput.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") {
      fecharPainel();
      searchInput.blur();
    }
    if (evento.key === "Backspace" && !searchInput.value) {
      const selecionados = options().filter((opt) => opt.selected);
      const ultimo = selecionados[selecionados.length - 1];
      if (ultimo) {
        toggleOption(ultimo);
      }
    }
  });

  document.addEventListener("click", (evento) => {
    // composedPath() (não evento.target/wrapper.contains) porque o clique num item do painel
    // recria o painel (innerHTML) dentro do próprio handler — na hora em que este listener roda na
    // fase de bubbling, o nó original já foi removido da árvore. composedPath() fica congelado no
    // momento do dispatch, então continua incluindo wrapper mesmo com o nó já desconectado.
    const path = typeof evento.composedPath === "function" ? evento.composedPath() : [];
    if (!path.includes(wrapper)) {
      fecharPainel();
    }
  });

  select.addEventListener("change", render);

  render();
}

document.querySelectorAll("select[multiple][data-chip-select]").forEach(initChipSelect);

// Envio automático das telas (salvar a nota ao sair do campo etc.). Nunca falha em silêncio: devolve
// { ok, dados, erro } e, quando a alteração não foi salva (sessão expirada, sem conexão, erro no servidor), o
// aviso já foi mostrado na tela.
let avisoNaoSalvoMostrado = false;

window.avisoNaoSalvo = (mensagem) => {
  if (avisoNaoSalvoMostrado || !systemFeedbackModalElement || !window.bootstrap) {
    return;
  }
  avisoNaoSalvoMostrado = true;
  systemFeedbackModalLabel.textContent = "Alteração não salva";
  systemFeedbackModalMessage.textContent = mensagem;
  window.bootstrap.Modal.getOrCreateInstance(systemFeedbackModalElement).show();
  systemFeedbackModalElement.addEventListener("hidden.bs.modal", () => {
    avisoNaoSalvoMostrado = false;
  }, { once: true });
};

// Salvamentos que falharam por falta de conexão (ou instabilidade do servidor) e que o sistema tenta de novo
// sozinho: quando a conexão volta (evento "online") e a cada 15 segundos. Enquanto houver algum pendente,
// o navegador pergunta antes de fechar ou sair da página.
window.salvamentoPendente = (() => {
  const pendentes = new Map();
  let intervalo = null;

  const tentarTodos = () => {
    if (navigator.onLine === false) return;
    [...pendentes.values()].forEach((tentar) => tentar());
  };

  const atualizarIntervalo = () => {
    if (pendentes.size > 0 && !intervalo) {
      intervalo = setInterval(tentarTodos, 15000);
    } else if (pendentes.size === 0 && intervalo) {
      clearInterval(intervalo);
      intervalo = null;
    }
  };

  window.addEventListener("online", tentarTodos);
  window.addEventListener("beforeunload", (evento) => {
    if (pendentes.size > 0) {
      evento.preventDefault();
      evento.returnValue = "";
    }
  });

  return {
    marcar(chave, tentar) {
      pendentes.set(chave, tentar);
      atualizarIntervalo();
    },
    limpar(chave) {
      pendentes.delete(chave);
      atualizarIntervalo();
    },
    limparTudo() {
      pendentes.clear();
      atualizarIntervalo();
    },
    quantidade: () => pendentes.size,
  };
})();

const mensagemSemConexao =
  "Sem conexão com o sistema: esta alteração ainda NÃO foi salva. O sistema vai tentar de novo sozinho assim que a conexão voltar. Não feche esta página até a linha mostrar \"Salvo\".";
const mensagemServidorInstavel =
  "O sistema teve um problema e esta alteração ainda NÃO foi salva. Ele vai tentar de novo sozinho em instantes. Não feche esta página até a linha mostrar \"Salvo\".";

// opcoes.avisar = false: não mostra o aviso (usado nas novas tentativas automáticas, para não repetir o aviso).
// resultado.repetir = true: falha passageira (conexão ou servidor), vale tentar de novo com os mesmos dados.
window.enviarAutomatico = async (url, formData, opcoes = {}) => {
  const avisar = opcoes.avisar !== false;
  const falhar = (erro, dados, repetir = false) => {
    if (avisar) window.avisoNaoSalvo(erro);
    return { ok: false, erro, dados, repetir };
  };

  let resposta;
  try {
    resposta = await fetch(url, {
      method: "POST",
      body: formData,
      headers: {
        "X-Requested-With": "XMLHttpRequest",
        "X-App-Versao": document.querySelector('meta[name="app-versao"]')?.content ?? "",
      },
      credentials: "same-origin",
    });
  } catch {
    return falhar(mensagemSemConexao, undefined, true);
  }

  const ehJson = resposta.headers.get("content-type")?.includes("json");
  if (!ehJson) {
    return resposta.status >= 500
      ? falhar(mensagemServidorInstavel, undefined, true)
      : falhar("Sua sessão expirou e esta alteração NÃO foi salva. Recarregue a página (F5), entre de novo se o sistema pedir e digite a nota outra vez.");
  }

  let dados;
  try {
    dados = await resposta.json();
  } catch {
    // Resposta cortada no meio (conexão caiu durante o envio).
    return falhar(mensagemSemConexao, undefined, true);
  }
  if (dados.versaoNova) {
    // A tela é de uma versão anterior do sistema: avisa e recarrega quando a pessoa fechar o aviso.
    window.avisoNaoSalvo(dados.error);
    if (systemFeedbackModalElement && window.bootstrap) {
      systemFeedbackModalLabel.textContent = "Sistema atualizado";
      systemFeedbackModalElement.addEventListener("hidden.bs.modal", () => {
        window.salvamentoPendente.limparTudo();
        window.location.reload();
      }, { once: true });
    } else {
      window.salvamentoPendente.limparTudo();
      window.location.reload();
    }
    return { ok: false, erro: dados.error, dados };
  }
  if (dados.sessaoExpirada) {
    return falhar(dados.error, dados);
  }
  return dados.succeeded === false
    ? { ok: false, erro: dados.error || "Não foi possível salvar.", dados }
    : { ok: true, dados };
};

// Salvamento automático de uma linha de notas sem apagar o que foi lançado em outra tela.
// Cada campo guarda em data-original o valor que a tela conhece do servidor; o servidor só grava os campos
// que a pessoa mudou e recusa (conflito) se algum deles foi alterado em outro lugar nesse meio-tempo.
window.notasLinha = {
  anexarOriginais(formData, campos) {
    formData.append("comparar", "1");
    campos.forEach((c) => formData.append("original_" + c.name, c.dataset.original ?? ""));
  },
  // O que cada campo tinha no momento do envio (para não apagar o que for digitado enquanto ele está a caminho).
  fotografar(campos) {
    const enviados = {};
    campos.forEach((c) => { enviados[c.name] = c.value; });
    return enviados;
  },
  // Coloca nos campos (e nos originais) os valores que estão gravados no servidor. Com "enviados", só troca o
  // que está na tela nos campos que a pessoa não mexeu desde o envio: o que ela digitou nesse meio-tempo
  // continua lá (e segue no próximo salvamento). Devolve true se algum campo ficou com o valor digitado.
  aplicar(campos, valores, enviados) {
    if (!valores) return false;
    let manteveDigitado = false;
    campos.forEach((c) => {
      if (!Object.prototype.hasOwnProperty.call(valores, c.name)) return;
      c.dataset.original = valores[c.name];
      if (enviados && Object.prototype.hasOwnProperty.call(enviados, c.name) && c.value !== enviados[c.name]) {
        manteveDigitado = true;
        return;
      }
      c.value = valores[c.name];
    });
    return manteveDigitado;
  },
};
