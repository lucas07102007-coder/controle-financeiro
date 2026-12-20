// ========================================
// VERSÃO DO APLICATIVO
// Troque este número a cada atualização
// (v4 → v5 → v6 ...)
// ========================================

const VERSAO = "v4";

const CACHE_NAME = "controle-financeiro-" + VERSAO;

// Arquivos guardados para o app funcionar sem internet
const ARQUIVOS_CACHE = [
    "./",
    "./index.html",
    "./painel.html",
    "./manifest.json",
    "./css/inicio.css",
    "./css/style.css",
    "./js/script.js",
    "./icons/icon-192.png",
    "./icons/icon-512.png"
];


// ========================================
// INSTALAÇÃO
// Guarda os arquivos no cache.
// Se algum arquivo não existir, os outros
// continuam sendo guardados normalmente.
// ========================================

self.addEventListener("install", (event) => {

    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {

            return Promise.all(
                ARQUIVOS_CACHE.map((url) => {

                    return fetch(new Request(url, { cache: "reload" }))
                        .then((resposta) => {
                            if (resposta.ok) {
                                return cache.put(url, resposta);
                            }
                        })
                        .catch(() => {
                            // Ignora arquivo que não foi encontrado
                        });

                })
            );

        })
    );

    // Ativa a nova versão sem esperar
    self.skipWaiting();
});


// ========================================
// ATIVAÇÃO
// Apaga os caches de versões antigas.
// (Isso NÃO mexe no localStorage.)
// ========================================

self.addEventListener("activate", (event) => {

    event.waitUntil(
        caches.keys().then((nomes) => {

            return Promise.all(
                nomes.map((nome) => {

                    if (
                        nome.startsWith("controle-financeiro-") &&
                        nome !== CACHE_NAME
                    ) {
                        return caches.delete(nome);
                    }

                })
            );

        })
    );

    // Assume o controle das janelas abertas
    self.clients.claim();
});


// ========================================
// BUSCA DE ARQUIVOS
// Estratégia: REDE PRIMEIRO.
// 1) Tenta buscar a versão mais nova na internet
// 2) Se não conseguir (offline), usa o cache
// ========================================

self.addEventListener("fetch", (event) => {

    const requisicao = event.request;

    // Só trata requisições GET
    if (requisicao.method !== "GET") {
        return;
    }

    // Só trata arquivos do próprio site
    // (o Chart.js da internet segue o caminho normal)
    const url = new URL(requisicao.url);

    if (url.origin !== self.location.origin) {
        return;
    }

    event.respondWith(

        fetch(requisicao, { cache: "no-cache" })

            .then((respostaRede) => {

                // Guarda uma cópia atualizada no cache
                if (respostaRede && respostaRede.status === 200) {

                    const copia = respostaRede.clone();

                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(requisicao, copia);
                    });
                }

                return respostaRede;
            })

            .catch(() => {

                // Sem internet: usa o que está guardado
                return caches.match(requisicao, { ignoreSearch: true })
                    .then((respostaCache) => {

                        if (respostaCache) {
                            return respostaCache;
                        }

                        // Se for uma página, abre a tela inicial
                        if (requisicao.mode === "navigate") {
                            return caches.match("./index.html");
                        }

                    });
            })
    );
});