/* Authenticated laboratory UI. Served only through the protected route. */
(() => {
    'use strict';
    if(window.NeonAdminHosted!==true || window.NeonAdminLocal!==true || location.pathname!=='/admin/lab') return;
    function mount() {
        const game = document.getElementById('game');
        if (!game || document.getElementById('adminLocalConsole')) return;
        const make = (tag, cls, value) => {
            const node = document.createElement(tag);
            if (cls) node.className = cls;
            if (value) node.textContent = value;
            return node;
        };
        const shell = make('aside', 'admin-local-console');
        shell.id = 'adminLocalConsole';
        shell.hidden = true;
        shell.setAttribute('aria-label', 'Consola privada de pruebas');
        const panel = make('section', 'admin-local-console__panel');
        panel.id = 'adminLocalConsolePanel';
        panel.hidden = true;
        const header = make('header', 'admin-local-console__header');
        const title = make('strong', '', 'CONSOLA LOCAL');
        const badge = make('span', '', 'PRIVADA');
        header.append(title, badge);
        const log = make('div', 'admin-local-console__log');
        log.setAttribute('role', 'log');
        log.setAttribute('aria-label', 'Resultados de comandos');
        const form = make('form', 'admin-local-console__form');
        const input = make('input'), promptSymbol = make('span', '', '>');
        promptSymbol.setAttribute('aria-hidden', 'true');
        input.type = 'text';
        input.autocomplete = 'off';
        input.autocapitalize = 'none';
        input.spellcheck = false;
        input.maxLength = 180;
        input.placeholder = 'list';
        input.setAttribute('aria-label', 'Comando de pruebas');
        const submit = make('button', '', 'EJECUTAR');
        submit.type = 'submit';
        form.append(promptSymbol, input, submit);
        const manager = make('dialog', 'admin-local-panel');
        manager.setAttribute('aria-labelledby', 'adminLocalPanelTitle');
        const managerHead = make('header', 'admin-local-panel__header');
        const managerTitle = make('strong', '', 'PANEL DE PRUEBA LOCAL');
        managerTitle.id = 'adminLocalPanelTitle';
        const closeManager = make('button', '', 'CERRAR');
        closeManager.type = 'button';
        managerHead.append(managerTitle, closeManager);
        const privacyNote = make('p', 'admin-local-panel__note', 'Este panel solo muestra la partida y los perfiles de este entorno privado.');
        const realData = make('a', 'admin-local-panel__real', 'DATOS REALES ↗');
        realData.href = '/admin/panel';
        realData.target = '_blank';
        realData.rel = 'noopener noreferrer';
        const runSection = make('section', 'admin-local-panel__block');
        const runTitle = make('h2', '', 'Partidas de prueba');
        const state = make('pre', 'admin-local-panel__state');
        state.setAttribute('aria-live', 'polite');
        const recent = make('ul', 'admin-local-panel__list');
        const actions = make('div', 'admin-local-panel__actions');
        const refresh = make('button', '', 'ACTUALIZAR');
        const pause = make('button', '', 'PAUSAR / REANUDAR');
        const restart = make('button', '', 'REINICIAR');
        for (const button of [refresh, pause, restart]) button.type = 'button';
        actions.append(refresh, pause, restart);
        runSection.append(runTitle, state, recent, actions);
        const userSection = make('section', 'admin-local-panel__block');
        userSection.append(make('h2', '', 'Usuarios locales'));
        const users = make('ul', 'admin-local-panel__list');
        userSection.append(users);
        manager.append(managerHead, privacyNote, runSection, userSection, realData);
        const keys = make('small', 'admin-local-console__hint', 'INTRO ejecuta · ↑ ↓ historial · ESC cierra');
        panel.append(header, log, form, keys);
        const toggle = make('button', 'admin-local-console__toggle', '>_  LABORATORIO');
        toggle.type = 'button';
        toggle.setAttribute('aria-controls', panel.id);
        toggle.setAttribute('aria-expanded', 'false');
        shell.append(panel, toggle, manager);
        document.body.append(shell);
        const history = [];
        let cursor = 0, draft = '';
        function add(kind, value) {
            log.append(make('p', 'admin-local-console__' + kind, String(value)));
            if (log.children.length > 40) log.firstElementChild.remove();
            log.scrollTop = log.scrollHeight;
        }
        function show(open, focus = true) {
            panel.hidden = !open;
            toggle.setAttribute('aria-expanded', String(open));
            toggle.textContent = open ? '×  CERRAR CONSOLA' : '>_  LABORATORIO';
            if (focus) (open ? input : toggle).focus({preventScroll:true});
        }
        function sync() {
            const hidden = game.hidden || game.classList.contains('hidden') || game.getAttribute('aria-hidden') === 'true';
            if (hidden) { show(false, false); if (manager.open) manager.close(); }
            shell.hidden = hidden;
        }
        const runBridge = () => window.NeonAdminRun;
        const describe = result => typeof result === 'string' ? result : result?.message || 'Sin información disponible.';
        function list(node, items, render, empty) {
            node.replaceChildren(...(Array.isArray(items) && items.length ? items.slice(0, 10).map(item => make('li', '', render(item))) : [make('li', '', empty)]));
        }
        let managerGeneration = 0, armedRestart = false;
        async function renderManager(extra = '') {
            const generation = ++managerGeneration;
            const bridge = runBridge();
            let info, response;
            try {
                info = await bridge?.panelState?.();
                response = await bridge?.execute?.('status');
            } catch { response = 'Estado no disponible.'; }
            if (generation !== managerGeneration || !manager.open) return;
            state.textContent = [extra, describe(response)].filter(Boolean).join('\n\n');
            pause.disabled = info?.canPause !== true;
            pause.textContent = info?.paused ? 'REANUDAR' : 'PAUSAR';
            restart.disabled = info?.canRestart !== true;
            list(recent, info?.runs, run => [run.label, run.status, run.time].filter(Boolean).join(' · '), 'No hay historial local en esta sesión.');
            list(users, info?.users, user => [user.name, user.role, user.status].filter(Boolean).join(' · '), 'Administrador · Perfil privado actual');
        }
        function openManager() {
            if (!manager.open) manager.showModal();
            closeManager.focus({preventScroll:true});
            void renderManager();
        }
        async function managerAction(command) {
            const bridge = runBridge();
            if (typeof bridge?.execute !== 'function') return;
            try { await renderManager(describe(await bridge.execute(command))); }
            catch { await renderManager('No se pudo completar la acción.'); }
        }
        closeManager.addEventListener('click', () => manager.close());
        refresh.addEventListener('click', () => void renderManager());
        pause.addEventListener('click', () => void managerAction('pause'));
        restart.addEventListener('click', () => {
            if (armedRestart) { armedRestart = false; restart.textContent = 'REINICIAR'; void managerAction('restart'); return; }
            armedRestart = true;
            restart.textContent = 'CONFIRMAR REINICIO';
        });
        manager.addEventListener('close', () => {
            armedRestart = false;
            restart.textContent = 'REINICIAR';
            ++managerGeneration;
            if (!shell.hidden && !panel.hidden) input.focus({preventScroll:true});
        });
        add('note', 'Solo para pruebas. Escribe list para ver comandos o panel para gestionar el vuelo.');
        add('note', 'list · zone · boss · object · start andromeda · power 2 · time 40:00 · goto 100 200');
        add('note', 'stats · list stats · stat speed 240');
        toggle.addEventListener('click', () => show(panel.hidden));
        let busy = false;
        form.addEventListener('submit', async event => {
            event.preventDefault();
            event.stopPropagation();
            const line = input.value.trim();
            if (!line || busy) return;
            if (history.at(-1) !== line) {
                history.push(line);
                if (history.length > 50) history.shift();
            }
            cursor = history.length;
            draft = '';
            input.value = '';
            add('command', '> ' + line);
            if (/^panel$/i.test(line)) { openManager(); return; }
            const execute = window.NeonAdminRun?.execute;
            if (typeof execute !== 'function') { add('error', 'Comandos no disponibles en esta partida.'); return; }
            busy = true;
            try {
                const result = await execute.call(window.NeonAdminRun, line);
                add(result?.ok === false ? 'error' : 'result', typeof result === 'string' ? result : result?.message || 'Comando procesado.');
            } catch {
                add('error', 'No se pudo ejecutar el comando. Escribe list para ver ejemplos.');
            } finally { busy = false; }
        });
        // Target/bubble phase: preserve native input activation, but never let game listeners consume text or keys.
        shell.addEventListener('keydown', event => {
            event.stopPropagation();
            if (event.key === 'Escape' && !panel.hidden && !manager.open) {
                event.preventDefault(); show(false); return;
            }
            if (event.target !== input || !['ArrowUp','ArrowDown'].includes(event.key)) return;
            event.preventDefault();
            if (cursor === history.length) draft = input.value;
            cursor = Math.max(0, Math.min(history.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
            input.value = cursor === history.length ? draft : history[cursor];
            input.setSelectionRange(input.value.length, input.value.length);
        });
        for (const type of ['keyup', 'keypress', 'pointerdown', 'pointerup', 'click', 'touchstart', 'touchend']) {
            shell.addEventListener(type, event => event.stopPropagation());
        }
        new MutationObserver(sync).observe(game, {attributes:true, attributeFilter:['class', 'hidden', 'aria-hidden']});
        sync();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once:true});
    else mount();
})();
