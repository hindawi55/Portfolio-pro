import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SiteCMSProvider } from './context/SiteCMSContext';
import { installGlobalErrorGuards, recordDiagnosticError } from './utils/errorDiagnostics';
import { DEFAULT_THEME_CONFIG } from './data/themePresets';
import { applySiteTheme } from './utils/themeEngine';
import './index.css';

installGlobalErrorGuards();
try {
  const savedVisitorMode = window.localStorage.getItem('eao_visitor_theme_mode_v1');
  if (savedVisitorMode === 'light') {
    applySiteTheme({ ...DEFAULT_THEME_CONFIG, paletteId: 'editorial-ivory' });
  } else {
    applySiteTheme(DEFAULT_THEME_CONFIG);
  }
} catch {
  applySiteTheme(DEFAULT_THEME_CONFIG);
}

function renderBootstrapFallback(error: unknown) {
  try {
    const target = document.getElementById('root') || document.body;
    if (!target) return;
    target.textContent = '';

    const isAr = document.documentElement.lang === 'ar';
    const isLight = document.documentElement.getAttribute('data-theme-mode') === 'light';

    const shell = document.createElement('div');
    shell.setAttribute('role', 'alert');
    shell.setAttribute('dir', isAr ? 'rtl' : 'ltr');
    shell.style.minHeight = '100vh';
    shell.style.display = 'flex';
    shell.style.alignItems = 'center';
    shell.style.justifyContent = 'center';
    shell.style.padding = '24px 16px';
    shell.style.background = isLight ? '#f8f6f2' : '#090c12';
    shell.style.color = isLight ? '#0f172a' : '#f8fafc';
    shell.style.fontFamily = isAr ? 'Cairo, sans-serif' : 'Inter, sans-serif';

    const card = document.createElement('div');
    card.style.maxWidth = '520px';
    card.style.width = '100%';
    card.style.padding = '24px';
    card.style.borderRadius = '16px';
    card.style.background = isLight ? '#ffffff' : '#131822';
    card.style.border = isLight
      ? '1px solid rgba(15, 23, 42, 0.14)'
      : '1px solid rgba(226, 177, 112, 0.35)';
    card.style.boxShadow = '0 18px 48px rgba(0, 0, 0, 0.14)';

    const title = document.createElement('h2');
    title.style.margin = '0 0 10px';
    title.style.fontSize = '1.15rem';
    title.textContent = isAr
      ? 'تعذّر إقلاع الواجهة مؤقتاً'
      : 'Interface failed to initialize';

    const msg = document.createElement('p');
    msg.style.margin = '0 0 18px';
    msg.style.fontSize = '0.95rem';
    msg.style.lineHeight = '1.65';
    msg.style.opacity = '0.82';
    const errText = error instanceof Error ? error.message : String(error || 'Unknown error');
    msg.textContent = isAr
      ? `حدث خطأ أثناء تحميل التطبيق (${errText}). يمكنك إعادة تحميل الصفحة الآن.`
      : `An error interrupted startup (${errText}). Please reload the page to retry.`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.style.minHeight = '44px';
    btn.style.padding = '0 20px';
    btn.style.borderRadius = '10px';
    btn.style.border = 'none';
    btn.style.cursor = 'pointer';
    btn.style.fontWeight = '700';
    btn.style.background = '#b8823c';
    btn.style.color = '#ffffff';
    btn.textContent = isAr ? 'إعادة تحميل الصفحة' : 'Reload Page';
    btn.addEventListener('click', () => window.location.reload());

    card.appendChild(title);
    card.appendChild(msg);
    card.appendChild(btn);
    shell.appendChild(card);
    target.appendChild(shell);
  } catch {
    // Ignore DOM fallback render errors
  }
}

try {
  const rootEl = document.getElementById('root');
  if (!rootEl) {
    throw new Error('Root mount container (#root) was not found in index.html');
  }

  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <ErrorBoundary scope="app" moduleName="Application Root">
        <SiteCMSProvider>
          <App />
        </SiteCMSProvider>
      </ErrorBoundary>
    </React.StrictMode>
  );
} catch (error) {
  recordDiagnosticError({
    module: 'main.tsx',
    action: 'bootstrapReactApp',
    error,
    severity: 'critical',
  });
  renderBootstrapFallback(error);
}
