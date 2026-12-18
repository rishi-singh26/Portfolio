(function () {
    var printButton = document.getElementById('print-btn');

    printButton.addEventListener('click', function () { window.print(); });

    // The button needs JavaScript, so it is hidden in the HTML until now
    printButton.hidden = false;

    /* ---------- Configurable resume ----------
       The resume in resume.html is the default. When database/resumes/index.json
       on the `database` branch names a version, that version's JSON file is
       fetched and the page is rebuilt from it. Anything else (no file, empty
       file, no version, a failed or invalid fetch) leaves the default in place. */
    var BASE = 'https://cdn.jsdelivr.net/gh/rishi-singh26/Portfolio@database/database/resumes/';
    var TIMEOUT_MS = 5000;
    var MIN_LOADING_MS = 1500; // shorter than this reads as a flicker
    var VERSION_PATTERN = /^[a-z0-9-]+$/;
    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var DASH = '–';
    var DOT = '·';

    var paper = document.getElementById('main');

    function fetchText(url) {
        var controller = new AbortController();
        var timer = setTimeout(function () { controller.abort(); }, TIMEOUT_MS);

        return fetch(url, { signal: controller.signal, credentials: 'omit' })
            .then(function (response) {
                if (!response.ok) { throw new Error('HTTP ' + response.status); }
                return response.text();
            })
            .finally(function () { clearTimeout(timer); });
    }

    // Returns the selected version name, or null when the default should stay
    function readSelectedVersion(text) {
        if (!text.trim()) { return null; }
        var index = JSON.parse(text);
        var version = index && index.version;
        return typeof version === 'string' && VERSION_PATTERN.test(version) ? version : null;
    }

    /* ---------- DOM helpers (text only, never innerHTML) ---------- */
    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) { node.className = className; }
        if (text !== undefined) { node.textContent = text; }
        return node;
    }

    function append(parent) {
        for (var i = 1; i < arguments.length; i++) {
            if (arguments[i]) { parent.appendChild(arguments[i]); }
        }
        return parent;
    }

    function parseUrl(value) {
        try {
            var url = new URL(value);
            return url.protocol === 'https:' || url.protocol === 'mailto:' ? url : null;
        } catch (e) {
            return null;
        }
    }

    // Link for a safe URL, otherwise a plain span so a bad URL can't run anything
    function link(content, value, label) {
        var url = parseUrl(value);
        if (!url) { return el('span', null, typeof content === 'string' ? content : undefined); }

        var a = el('a', 'text-link link');
        a.setAttribute('href', value);
        if (typeof content === 'string') { a.textContent = content; } else { a.appendChild(content); }

        if (url.protocol === 'https:' && url.hostname !== window.location.hostname) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            if (label) { a.setAttribute('aria-label', label + ' (opens in a new tab)'); }
        }
        return a;
    }

    function formatMonth(value) {
        var parts = /^(\d{4})-(\d{2})$/.exec(value || '');
        return parts && MONTHS[Number(parts[2]) - 1] ? MONTHS[Number(parts[2]) - 1] + ' ' + parts[1] : value;
    }

    function time(value) {
        var node = el('time', null, formatMonth(value));
        node.setAttribute('datetime', value);
        return node;
    }

    function dateRange(start, end) {
        var p = el('p', 'entry-date');
        append(p, time(start), document.createTextNode(' ' + DASH + ' '));
        if (end) { p.appendChild(time(end)); } else { p.appendChild(document.createTextNode('Present')); }
        return p;
    }

    function block(id, title) {
        var section = el('section', 'block');
        section.setAttribute('aria-labelledby', id);
        var heading = el('h2', 'block-title eyebrow', title);
        heading.id = id;
        return append(section, heading);
    }

    function entryTitle(title, suffix) {
        var h3 = el('h3', 'entry-title', title + (suffix ? ' ' : ''));
        if (suffix) { h3.appendChild(el('span', null, DOT + ' ' + suffix)); }
        return h3;
    }

    /* ---------- Sections ---------- */
    function buildHead(basics) {
        var header = el('header', 'resume-head');
        var contacts = el('ul', 'resume-contact');

        basics.contacts.forEach(function (contact) {
            append(contacts, append(el('li'), link(contact.text, contact.url)));
        });

        return append(header,
            el('h1', 'resume-name serif', basics.name),
            el('p', 'resume-role', basics.role + ' ' + DOT + ' ' + basics.location),
            contacts);
    }

    function buildSummary(summary) {
        return append(block('h-summary', 'Summary'), el('p', null, summary));
    }

    function buildExperience(items) {
        var list = el('ol', 'entries');

        items.forEach(function (job) {
            var bullets = el('ul', 'bullets');
            job.bullets.forEach(function (text) { bullets.appendChild(el('li', null, text)); });

            append(list, append(el('li', 'entry'),
                append(el('div', 'entry-head'), entryTitle(job.title, job.company), dateRange(job.start, job.end)),
                el('p', 'entry-meta', job.meta),
                bullets));
        });

        return append(block('h-experience', 'Experience'), list);
    }

    function buildEducation(items) {
        var section = block('h-education', 'Education');

        items.forEach(function (school) {
            var entry = append(el('div', 'entry'),
                append(el('div', 'entry-head'), entryTitle(school.title, school.institution), dateRange(school.start, school.end)));
            school.meta.forEach(function (text) { entry.appendChild(el('p', 'entry-meta', text)); });
            section.appendChild(entry);
        });

        return section;
    }

    function buildSkills(items) {
        var list = el('dl', 'skills');

        items.forEach(function (skill) {
            append(list, append(el('div', 'skill'), el('dt', null, skill.label), el('dd', null, skill.items)));
        });

        return append(block('h-skills', 'Skills'), list);
    }

    function displayUrl(value) {
        return value.replace(/^https?:\/\//, '').replace(/\/$/, '');
    }

    function buildProjects(items) {
        var list = el('ul', 'entries compact');

        items.forEach(function (project) {
            var text = append(el('p'), el('strong', null, project.name), document.createTextNode(' '),
                el('span', null, DASH + ' ' + project.description));
            var host = project.url
                ? link(displayUrl(project.url), project.url, project.name + ', ' + displayUrl(project.url))
                : el('span', 'project-host', project.status || '');

            host.className = 'project-host' + (host.tagName === 'A' ? ' text-link link' : '');

            append(list, append(el('li', 'entry project'), text, host));
        });

        return append(block('h-projects', 'Selected projects'), list);
    }

    function buildCertifications(items) {
        var list = el('ul', 'entries compact');

        items.forEach(function (cert) {
            var name = el('strong', null, cert.name);
            var text = append(el('p'),
                link(name, cert.url, cert.name + ' credential'), document.createTextNode(' '),
                el('span', null, DASH + ' ' + cert.issuer));

            append(list, append(el('li', 'entry project'), text, el('span', 'entry-date', formatMonth(cert.date))));
        });

        return append(block('h-certifications', 'Certifications'), list);
    }

    function validate(data) {
        var arrays = ['experience', 'education', 'skills', 'projects', 'certifications'];
        if (!data || typeof data !== 'object' || !data.basics || !Array.isArray(data.basics.contacts) ||
            typeof data.summary !== 'string') {
            throw new Error('Invalid resume data');
        }
        arrays.forEach(function (key) {
            if (!Array.isArray(data[key])) { throw new Error('Invalid resume data: ' + key); }
        });
    }

    // Builds both pages before touching the DOM, so a bad file can't leave a half-rendered resume
    function buildPages(data) {
        validate(data);

        var page1 = append(el('div', 'page'),
            buildHead(data.basics), buildSummary(data.summary),
            buildExperience(data.experience), buildEducation(data.education));
        var page2 = append(el('div', 'page'),
            buildSkills(data.skills), buildProjects(data.projects), buildCertifications(data.certifications));

        var fragment = document.createDocumentFragment();
        return append(fragment, page1, page2);
    }

    function showLoading() {
        var status = el('p', 'resume-loading', 'Checking for resume version…');
        status.setAttribute('role', 'status');
        paper.setAttribute('aria-busy', 'true');
        printButton.parentNode.insertBefore(status, printButton);
        return status;
    }

    function init() {
        var status = showLoading();
        var shownAt = Date.now();

        function finish() {
            paper.removeAttribute('aria-busy');
            if (status.parentNode) { status.parentNode.removeChild(status); }
        }

        fetchText(BASE + 'index.json')
            .then(function (text) {
                var version = readSelectedVersion(text);
                if (!version) { return null; }
                return fetchText(BASE + version + '.json').then(function (json) {
                    return buildPages(JSON.parse(json));
                });
            })
            .catch(function () { return null; /* keep the default resume */ })
            .then(function (pages) {
                // Keep the indicator up for the minimum time, and swap the content
                // at the same moment it goes away so nothing changes under it earlier
                var wait = Math.max(0, MIN_LOADING_MS - (Date.now() - shownAt));
                setTimeout(function () {
                    if (pages) { paper.replaceChildren(pages); }
                    finish();
                }, wait);
            });
    }

    if (paper && window.fetch && window.AbortController && paper.replaceChildren) { init(); }
})();
