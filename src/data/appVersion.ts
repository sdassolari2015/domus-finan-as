export interface AppReleaseNote {
  version: string;
  releaseDate: string;
  title: string;
  changes: string[];
}

export const CURRENT_APP_VERSION = '3.3.0';
export const PERMANENT_APP_LINK = 'https://domus-finan-as.vercel.app';
export const STANDALONE_CACHE_NAME = 'domus-standalone-cache-v3.3.0';

export const APP_RELEASES: AppReleaseNote[] = [
  {
    version: '3.3.0',
    releaseDate: 'Versão Atual',
    title: 'Alteração de Renda Deste Mês em Diante & Login Google Obrigatório Sempre ao Abrir',
    changes: [
      'Alterar Renda Deste Mês em Diante ou Somente no Mês: Ao alterar qualquer entrada de renda (Salário PM, Pró-labore, Salário da Viviane ou Depilação — clicando direto no valor na tabela ou pelo botão de editar), o app pergunta se você deseja atualizar daquele mês em diante ou somente naquele mês.',
      'Login Google Sempre Obrigatório ao Abrir: O aplicativo nunca entra automaticamente sem confirmar o login — toda vez que for aberto, exibe a tela para entrar com a Conta Google autorizada.',
    ],
  },
  {
    version: '3.2.0',
    releaseDate: 'Versão Anterior',
    title: 'Despesas Fixas Contínuas, Relatório Resumido do Mês & Criação/Edição de Categorias',
    changes: [
      'Ciclo de Despesas Fixas Contínuo: Toda despesa fixa se repete automaticamente todos os meses e nunca some ao virar o mês. Ao apagar uma despesa fixa no mês atual, ela some deste mês em diante nos lançamentos futuros sem apagar os meses passados.',
      'Quadro de Relatório Resumido do Mês (Entradas vs. Gastos): Novo painel no topo da aba Relatórios (acima do Saldo Devedor) comparando o total que entrou com o total gasto no mês para ver imediatamente se sobrou saldo ou se os gastos superaram as entradas.',
      'Criar e Editar Categorias dos Gastos: Crie novas categorias ou edite/renomeie as categorias existentes tanto na aba Relatórios quanto diretamente dentro da janela de Novo Lançamento / Editar Despesa.',
    ],
  },
  {
    version: '3.1.0',
    releaseDate: 'Versão Anterior',
    title: 'Abas de Cada Mês & Lançamento Automático de Parcelas Futuras',
    changes: [
      'Barra de Abas de Cada Mês: Navegue entre os meses (Out/26, Nov/26, Dez/26, Jan/27...) com 1 clique igual a abas de planilha e veja o contador de contas parceladas em cada mês.',
      'Avanço e Projeção Automática de Parcelas: Ao lançar ou editar qualquer conta parcelada (ex: 1/12, 2/20, 1/3), o sistema projeta automaticamente as parcelas seguintes nos meses futuros alterando o número da parcela (2/12, 3/12... até encerrar).',
      'Sincronização Inteligente no Botão Gerar Próximo Mês: Mesmo que o mês seguinte já tenha sido aberto antes, novas contas parceladas adicionadas no mês atual são sincronizadas automaticamente em todos os meses seguintes.',
    ],
  },
  {
    version: '3.0.0',
    releaseDate: 'Versão Anterior',
    title: 'Visual Mais Limpo, Conexão WhatsApp Simplificada & Link Oficial GitHub/Vercel',
    changes: [
      'Conexão WhatsApp Simplificada: Removidas caixas duplicadas de QR Code, tutoriais antigos da Meta, URL de Webhook e botões de configuração já concluídos — mantendo apenas status direto e troca rápida de token recolhida.',
      'Link Oficial Definitivo: A tela de Instalação e o instalador para PC agora apontam sempre para o link oficial publicado via GitHub/Vercel (domus-finan-as.vercel.app).',
      'Barra Superior Mais Limpa: Removido excesso de textos e botões secundários no topo do aplicativo para uma navegação mais direta e organizada.',
    ],
  },
  {
    version: '2.9.9',
    releaseDate: 'Versão Anterior',
    title: 'Login Obrigatório com Conta Google & Controle de Permissões Aprovadas',
    changes: [
      'Acesso Exclusivo com Conta Google: Apenas contas Google cadastradas e aprovadas pelo administrador conseguem entrar e visualizar a planilha.',
      'Gerenciador de Permissões em Tempo Real: Aprove solicitações ou cadastre novos e-mails no botão Permissões.',
    ],
  },
  {
    version: '2.8.1',
    releaseDate: 'Versão Anterior',
    title: 'Acesso Rápido no PC & Celular com Sincronização em Nuvem 24h',
    changes: [
      'Visão Geral com Entradas no topo, Cronograma de Contas informativo, gestão de Cartões/Contas, 3 abas em Boletos e Fixas e aba de Saldo Devedor em Relatórios.',
      'Sincronização em Tempo Real 24h com Google Cloud Firestore mantendo todos os dados da família salvos na nuvem.',
    ],
  },
];

export const ACK_VERSION_STORAGE_KEY = 'domus_acknowledged_version_v1';

export function getAcknowledgedVersion(): string | null {
  try {
    return localStorage.getItem(ACK_VERSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAcknowledgedVersion(version: string): void {
  try {
    localStorage.setItem(ACK_VERSION_STORAGE_KEY, version);
  } catch {
    // Ignore storage errors
  }
}

export async function checkRemoteVersionJson(): Promise<AppReleaseNote | null> {
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data && typeof data.version === 'string' && Array.isArray(data.changes)) {
      return {
        version: data.version,
        releaseDate: data.releaseDate || 'Nova Atualização',
        title: data.title || 'Nova Versão Disponível',
        changes: data.changes,
      };
    }
    return null;
  } catch {
    return null;
  }
}

// Ensures the full production React bundle (/standalone/index.html, /standalone/app.js, /standalone/app.css)
// is cached in browser Cache Storage and /sw.js is registered for fast offline fallback.
export async function ensureStandaloneOfflineCache(): Promise<boolean> {
  try {
    if ('serviceWorker' in navigator) {
      await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    }
    if (!('caches' in window)) {
      return false;
    }
    const cache = await caches.open(STANDALONE_CACHE_NAME);
    const urls = [
      '/standalone/index.html',
      '/standalone/app.js',
      '/standalone/app.css',
      '/manifest.json',
      '/version.json',
      '/domus-logo.png',
      '/favicon.ico',
      '/apple-touch-icon.png',
      '/pwa-192x192.png',
      '/pwa-512x512.png',
    ];
    let coreReady = false;
    for (const url of urls) {
      try {
        const existing = await cache.match(url);
        if (!existing) {
          const res = await fetch(url, { cache: 'reload' });
          if (res && res.status === 200 && !res.redirected) {
            await cache.put(url, res.clone());
          }
        }
      } catch {
        // Ignore individual asset fetch error when offline
      }
    }
    const hasShell = await cache.match('/standalone/index.html');
    const hasJs = await cache.match('/standalone/app.js');
    coreReady = Boolean(hasShell && hasJs);
    return coreReady;
  } catch {
    return false;
  }
}

export async function applyInPlaceAppUpdate(newVersion: string): Promise<void> {
  setAcknowledgedVersion(newVersion);
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      for (const k of keys) {
        await caches.delete(k);
      }
      const cache = await caches.open(STANDALONE_CACHE_NAME);
      const refreshUrls = [
        '/standalone/index.html',
        '/standalone/app.js',
        '/standalone/app.css',
        '/version.json',
      ];
      for (const u of refreshUrls) {
        try {
          const res = await fetch(`${u}?t=${Date.now()}`, { cache: 'no-store' });
          if (res && res.status === 200 && !res.redirected) {
            await cache.put(u, res);
          }
        } catch {
          // Ignore if offline
        }
      }
    }
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const reg of registrations) {
        await reg.update();
      }
    }
  } catch {
    // Ignore cache cleanup errors
  }
}
