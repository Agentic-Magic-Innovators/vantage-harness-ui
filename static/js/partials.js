(function () {
    var PARTIALS = [
        { id: 'partial-login', url: '/static/partials/login.html?v=10' },
        { id: 'security', url: '/static/partials/security.html?v=10' },
        { id: 'design', url: '/static/partials/design.html?v=10' },
        { id: 'architecture', url: '/static/partials/architecture.html?v=10' },
        { id: 'roadmap', url: '/static/partials/roadmap.html?v=10' },
        { id: 'developers', url: '/static/partials/developers.html?v=10' },
    ];
    document.addEventListener('DOMContentLoaded', function () {
        Promise.all(
            PARTIALS.map(function (p) {
                return fetch(p.url)
                    .then(function (r) {
                        if (!r.ok) throw new Error('Failed to load partial: ' + p.url);
                        return r.text();
                    })
                    .then(function (html) {
                        var el = document.getElementById(p.id);
                        if (el) el.innerHTML = html;
                    });
            })
        ).then(function () {
            document.dispatchEvent(new CustomEvent('vantage:ready'));
        }).catch(function (err) {
            console.error('[Partials] Load failed:', err);
            document.dispatchEvent(new CustomEvent('vantage:ready'));
        });
    });
}());
