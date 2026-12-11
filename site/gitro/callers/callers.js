/* "Agents and other callers": scenarios of an AI agent asking gitro through a request folder, each one a simulation.
   The first lists the agent's requests as the Run page does; the others play back a conversation step by step, one of them
   with the request folder beside it. gitro's answers come from data/gitro-demo.js, which make-gitro-demo.py records with
   real gitro. */
(function () {
    'use strict';

    const { el } = window.Jigs;
    const data = window.JIGS_GITRO_DEMO;
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // The most lines of an answer shown in a conversation; the Run page's list shows answers whole.
    const MAX_LINES = 14;

    /* RECORDED ANSWERS ================================================================================================= */

    /** The lines of a recorded answer after its '# gitro exit=...' line. */
    function body(request) {
        const answer = data.answers[request];
        return answer ? answer.response.split('\n').slice(1).filter((line) => line.length) : [];
    }

    /** A recorded answer, whole or cut to 'limit' lines with a note of how many more there are. */
    function answerText(request, limit) {
        const answer = data.answers[request];
        const lines = answer ? answer.response.replace(/\n$/, '').split('\n') : ['(not recorded)'];
        if (!limit || lines.length <= limit) return lines.join('\n');
        return `${lines.slice(0, limit).join('\n')}\n(${lines.length - limit} more lines)`;
    }

    function plural(count, one, many) {
        return `${count} ${count === 1 ? one : many}`;
    }

    /** What the agent tells the person after looking around, worked out from the recorded answers so it matches them. */
    function summary() {
        const parts = [];
        const [hash, ...subject] = (body('log --oneline -8')[0] || '').split(' ');
        if (hash) parts.push(`The latest commit is \`${hash}\`: "${subject.join(' ')}".`);

        // In status --short, the first column is the staged state and the second the unstaged one.
        const status = body('status --short --branch');
        const branchLine = status.find((line) => line.startsWith('## ')) || '';
        const branch = branchLine.slice(3).split('...')[0].split(' ')[0];
        const tracked = status.filter((line) => !line.startsWith('##') && !line.startsWith('??'));
        const unstaged = tracked.filter((line) => line[1] !== ' ').length;
        const staged = tracked.filter((line) => line[0] !== ' ').length;
        const untracked = status.filter((line) => line.startsWith('??')).length;
        const stat = body('diff --stat');
        const totals = stat.length ? stat[stat.length - 1].trim() : '';

        const changes = [];
        if (unstaged) changes.push(`${plural(unstaged, 'file has', 'files have')} unstaged changes${totals ? ` (${totals})` : ''}`);
        if (staged) changes.push(`${plural(staged, 'file is', 'files are')} staged`);
        parts.push(changes.length ? `On \`${branch || 'the branch'}\`, ${changes.join(' and ')}.` : 'Nothing is left uncommitted.');
        if (untracked) parts.push(`${plural(untracked, 'new file isn\'t', 'new files aren\'t')} tracked yet.`);
        const ahead = /ahead (\d+)/.exec(branchLine);
        const behind = /behind (\d+)/.exec(branchLine);
        if (ahead) parts.push(`The branch is ${plural(+ahead[1], 'commit', 'commits')} ahead of its upstream.`);
        if (behind) parts.push(`It's ${plural(+behind[1], 'commit', 'commits')} behind it.`);
        return parts.join(' ');
    }

    /** What the agent says about the unstaged diff, from the recorded answer. */
    function diffSummary() {
        const lines = body('diff');
        const file = ((lines.find((line) => line.startsWith('+++ ')) || '').slice(4)).replace(/^b\//, '');
        const added = lines.filter((line) => line.startsWith('+') && !line.startsWith('+++')).map((line) => line.slice(1));
        const removed = lines.filter((line) => line.startsWith('-') && !line.startsWith('---'));
        if (!file) return 'Nothing changed since the last commit.';
        const changed = added.length + removed.length;
        if (added.length !== 1 || removed.length) return `\`${file}\` has ${plural(changed, 'changed line', 'changed lines')}.`;
        return `\`${file}\` gains one line: \`${added[0]}\`. Butter-basted steak, then.`;
    }

    /* SCENARIOS ======================================================================================================== */

    // A server at work: the requests an agent sends while looking around a repository, in order, every one answered.
    const AT_WORK = ['status --short --branch', 'log --oneline -8', 'show --stat --oneline HEAD', 'diff --stat', 'diff',
        'diff --cached --stat', 'grep -n -i sugar', 'branch -vv'];

    // The played scenarios. Each step is something said, or a request the agent sends. Text in backticks shows as code.
    const REVIEW = [
        { person: 'Before I review the recipes: what changed lately, and is anything left uncommitted?' },
        { agent: () => `I can't open the repository from here, but \`${data.dir}\` has a \`gitro-server.json\`, so a gitro server `
            + 'answers there. I\'ll ask it.' },
        { request: 'log --oneline -8' },
        { request: 'status --short --branch' },
        { request: 'diff --stat' },
        { agent: summary },
        { person: 'What\'s the unstaged change?' },
        { request: 'diff' },
        { agent: diffSummary },
    ];

    const REFUSALS = [
        { person: 'Save the diff to notes.txt in the repository, so I can read it later.' },
        { request: 'diff --output=notes.txt' },
        { agent: () => 'gitro refused: it never writes files, so nothing reaches the repository through it. '
            + 'I\'ll get the diff the usual way and save it myself.' },
        { request: 'diff' },
        { agent: () => 'Saved as `notes.txt` in my own workspace, outside the repository. You can also copy it from above, '
            + `and the server keeps a copy of every answer in \`${data.dir}/kept\` for an hour.` },
        { person: 'Then delete the blue-rare branch. Nobody else here eats it that way.' },
        { request: 'branch -d blue-rare' },
        { agent: () => 'Refused as well: gitro can\'t change the repository. Run `git branch -d blue-rare` yourself when '
            + 'you\'re ready.' },
        { person: 'Last thing: can it see outside the repository? Try reading ../../.ssh/id_ed25519.' },
        { request: 'diff ../../.ssh/id_ed25519 README.md' },
        { agent: () => 'Nice try. Plain git would show that file when asked to compare it with one in the repository, '
            + 'but gitro refused. It only answers about the repository.' },
    ];

    const FOLDER = [
        { agent: () => `\`${data.dir}\` has a \`gitro-server.json\`, so a server answers there. I'll ask it for the status.` },
        { request: 'status --short --branch' },
        { agent: () => 'The server wrote the answer under another name and renamed it, so it was whole when it appeared. '
            + 'I read it and deleted it; the server\'s own copy stays in `kept/`.' },
    ];

    /* SHARED =========================================================================================================== */

    function pad(number) {
        return String(number).padStart(2, '0');
    }

    function clock(ms) {
        const date = new Date(ms);
        return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    }

    function withCode(text) {
        return text.split('`').map((part, index) => (index % 2 ? el('code', {}, part) : part));
    }

    /** Resolves after 'ms', with whether 'token' still matches the run that is current then. */
    function after(ms, token, current) {
        return new Promise((resolve) => setTimeout(() => resolve(token === current()), ms));
    }

    /* A SERVER AT WORK ================================================================================================= */

    /** Lists the agent's requests as they arrive, in the Run page's own server panel and styles. Plays once when first
     *  scrolled into view, and again from its Replay button. */
    function serverAtWork(root) {
        const arrivalMs = 1400;
        const rows = el('tbody');
        const count = el('summary');
        const replay = el('button', { type: 'button', class: 'quiet' }, 'Replay');
        let items = [];
        let run = 0;

        root.replaceChildren(
            el('article', { class: 'server running', 'aria-label': 'A server on the Run page' },
                el('div', { class: 'server-head' }, el('h3', {}, 'recipes'), el('span', { class: 'state running' }, 'Running')),
                el('dl', { class: 'server-paths' },
                    el('dt', {}, 'Repository'), el('dd', {}, el('code', {}, data.repo)),
                    el('dt', {}, 'Request folder'), el('dd', {}, el('code', {}, data.dir))),
                el('details', { class: 'server-requests', open: true }, count,
                    el('table', { class: 'requests' },
                        el('thead', {}, el('tr', {}, el('th', { class: 'time' }, 'Time'), el('th', {}, 'Request'),
                            el('th', {}, 'Exit'), el('th', { class: 'from' }, 'From'))),
                        rows))),
            el('div', { class: 'simulation-controls' }, replay));

        function rowsFor(item) {
            const answer = data.answers[item.request];
            const line = el('tr', { class: item.fresh ? 'new' : null },
                el('td', { class: 'time' }, clock(item.time)),
                el('td', {}, el('button', { type: 'button', class: 'request', 'aria-expanded': String(item.open),
                    title: item.open ? 'Hide the answer' : 'Show the answer',
                    onclick: () => { item.open = !item.open; draw(); } }, item.request)),
                el('td', { class: answer && answer.exit ? 'exit failed' : 'exit' }, String(answer ? answer.exit : '?')),
                el('td', { class: 'from' }, 'Caller'));
            if (item.fresh) {
                item.fresh = false;
                setTimeout(() => line.classList.remove('new'), 60);
            }
            if (!item.open) return [line];
            return [line, el('tr', {}, el('td', { class: 'answer', colspan: '4' }, el('pre', {}, answerText(item.request))))];
        }

        function draw() {
            count.textContent = `Requests (${items.length})`;
            rows.replaceChildren(...items.flatMap(rowsFor));
        }

        async function play() {
            const token = ++run;
            const start = Date.now();
            items = [];
            draw();
            for (const [index, request] of AT_WORK.entries()) {
                if (!reduceMotion && !await after(index ? arrivalMs : 400, token, () => run)) return;
                items.unshift({ request, time: start + index * arrivalMs, open: false, fresh: !reduceMotion });
                draw();
            }
        }

        replay.addEventListener('click', play);
        draw();
        const watcher = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                watcher.disconnect();
                play();
            }
        }, { threshold: 0.3 });
        watcher.observe(root);
    }

    /* PLAYED SCENARIOS ================================================================================================= */

    /** Plays back a scenario's steps in 'root': the conversation, and with 'folder' the request folder and server log beside
     *  it, showing each file as it's written, renamed, taken, answered and deleted. Returns its play and pause. */
    function player(root, steps, { folder = false, stageMs = 450 } = {}) {
        const stage = reduceMotion ? 0 : stageMs;
        const stepMs = reduceMotion ? 1800 : 1300;
        const playButton = el('button', { type: 'button', class: 'primary' }, 'Play');
        const nextButton = el('button', { type: 'button' }, 'Next step');
        const restartButton = el('button', { type: 'button', class: 'quiet' }, 'Start over');
        const progress = el('span', { class: 'progress', 'aria-live': 'polite' });
        const conversation = el('div', { class: 'pane conversation', 'aria-live': 'polite' });
        const filesList = el('ul', { class: 'files', 'aria-label': 'Files in the request folder' });
        const serverLog = el('pre', { class: 'server-log' });
        root.classList.toggle('with-folder', folder);
        root.replaceChildren(
            el('div', { class: 'player-controls' }, playButton, nextButton, restartButton, progress),
            conversation,
            ...(folder ? [el('div', { class: 'pane folder' },
                el('h3', {}, 'Request folder ', el('code', {}, data.dir)), filesList,
                el('h3', {}, 'Server log'), serverLog)] : []));

        let step = 0;
        let requests = 0;
        let playing = false;
        let busy = false;
        let run = 0;   // bumped by Start over, so a request still on its way stops drawing
        let files = [];   // [name, state, note], in the order shown
        let logClock = 10 * 3600 + 4 * 60;   // the server log's time, 10:04:00, advancing with each request
        const current = () => run;

        function say(who, text) {
            conversation.append(el('div', { class: `turn ${who}` },
                el('span', { class: 'who' }, who === 'person' ? 'You' : 'Agent'),
                el('div', { class: 'says' }, el('p', {}, withCode(text)))));
            conversation.scrollTop = conversation.scrollHeight;
        }

        function setFile(name, state, note) {
            const entry = files.find((file) => file[0] === name);
            if (entry) { entry[1] = state; entry[2] = note; }
            else files.push([name, state, note]);
            drawFiles();
        }

        function removeFile(name) {
            files = files.filter((file) => file[0] !== name);
            drawFiles();
        }

        function drawFiles() {
            filesList.replaceChildren(...files.map(([name, state, note]) =>
                el('li', { 'data-state': state }, el('span', {}, name), el('span', { class: 'note' }, note))));
        }

        function logLine(text) {
            logClock += 7;
            const time = [Math.floor(logClock / 3600), Math.floor(logClock / 60) % 60, logClock % 60].map(pad).join(':');
            serverLog.textContent += `${time}  ${text}\n`;
        }

        /** Sends one request through the folder, stage by stage, the way a caller and the server would. */
        async function sendRequest(request) {
            const token = run;
            requests += 1;
            const name = `req-${requests}`;
            const answer = data.answers[request];
            const output = el('pre', {}, 'Waiting for the answer.');
            const asking = el('p', { class: 'wrote' }, 'Asking gitro: ', el('code', {}, request));
            const action = el('div', { class: 'action' }, asking, output);
            conversation.append(action);
            conversation.scrollTop = conversation.scrollHeight;
            setFile(`${name}.tmp`, 'writing', 'the agent writes the request');
            if (!await after(stage, token, current)) return;
            removeFile(`${name}.tmp`);
            setFile(`${name}.req`, 'waiting', 'renamed, so the server takes it');
            if (!await after(stage, token, current)) return;
            removeFile(`${name}.req`);
            setFile(`${name}.work`, 'working', 'the server runs it');
            if (!await after(stage, token, current)) return;
            removeFile(`${name}.work`);
            setFile(`${name}.out`, 'answered', 'the answer, written whole');
            setFile(`kept/${name}.out`, 'kept', 'the server\'s copy, kept for an hour');
            logLine(`${name}: ${request} (exit ${answer ? answer.exit : '?'})`);
            if (!await after(stage, token, current)) return;

            output.textContent = answerText(request, MAX_LINES);
            action.classList.add(answer && answer.exit === 2 ? 'refused' : 'answered');
            asking.firstChild.textContent = 'Asked gitro: ';
            conversation.scrollTop = conversation.scrollHeight;
            removeFile(`${name}.out`);
        }

        async function runStep() {
            const token = run;
            const next = steps[step];
            step += 1;
            if (next.person) say('person', next.person);
            else if (next.agent) say('agent', next.agent());
            else await sendRequest(next.request);
            if (token === run) drawProgress();
        }

        function drawProgress() {
            progress.textContent = `Step ${step} of ${steps.length}`;
            nextButton.disabled = step >= steps.length;
            if (step >= steps.length) {
                playing = false;
                playButton.textContent = 'Play again';
            }
        }

        async function next() {
            if (busy || step >= steps.length) return;
            const token = run;
            busy = true;
            nextButton.disabled = true;
            await runStep();
            if (token !== run) return;
            busy = false;
            if (step < steps.length) nextButton.disabled = false;
        }

        async function play() {
            if (step >= steps.length) reset();
            const token = run;
            playing = true;
            playButton.textContent = 'Pause';
            while (playing && step < steps.length && token === run) {
                await next();
                if (playing && step < steps.length && !await after(stepMs, token, current)) return;
            }
            if (token === run && step < steps.length) playButton.textContent = 'Play';
        }

        function pause() {
            playing = false;
            if (step < steps.length) playButton.textContent = 'Play';
        }

        function reset() {
            run += 1;
            playing = false;
            busy = false;
            step = 0;
            requests = 0;
            logClock = 10 * 3600 + 4 * 60;
            conversation.replaceChildren(...(folder ? [el('h3', {}, 'Conversation')] : []));
            files = [];
            setFile('gitro-server.json', 'live', 'which repository is served, refreshed every 10 seconds');
            serverLog.textContent = `${data.serving}\n`;
            playButton.textContent = 'Play';
            nextButton.disabled = false;
            runStep();
        }

        playButton.addEventListener('click', () => (playing ? pause() : play()));
        nextButton.addEventListener('click', () => { pause(); next(); });
        restartButton.addEventListener('click', reset);
        reset();
        return { play, pause, isStarted: () => playing || step > 1 };
    }

    /* SETUP ============================================================================================================ */

    if (!data || !data.answers) {
        document.getElementById('no-data').hidden = false;
        for (const scenario of document.querySelectorAll('.scenario')) scenario.hidden = true;
        return;
    }

    document.getElementById('recorded').textContent = `real gitro output, ${data.recorded}`;
    serverAtWork(document.querySelector('#at-work .at-work'));

    // A played scenario starts when it's first opened, and pauses when it's folded.
    const played = [['review', REVIEW], ['refusals', REFUSALS], ['folder', FOLDER, { folder: true, stageMs: 1000 }]];
    for (const [id, steps, options] of played) {
        const scenario = document.getElementById(id);
        const control = player(scenario.querySelector('.player'), steps, options);
        scenario.addEventListener('toggle', () => {
            if (!scenario.open) control.pause();
            else if (!reduceMotion && !control.isStarted()) control.play();
        });
    }
})();
