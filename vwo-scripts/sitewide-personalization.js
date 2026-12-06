(function () {

    var NAME_KEY = 'vwo_user_name';
    var INDUSTRY_KEY = 'vwo_user_industry';

    // Hero background per industry. Deep shades keep the white hero text readable.
    var INDUSTRY_THEMES = {
        ecommerce: { base: '#064E3B', glow: 'rgba(16, 185, 129, 0.35)' }, // green
        saas:      { base: '#3B0764', glow: 'rgba(168, 85, 247, 0.35)' }  // purple
    };

    // "E-commerce", "Ecommerce", "eCommerce " -> "ecommerce"; "SaaS" -> "saas"
    function normalizeIndustry(value) {
        var v = String(value).toLowerCase().replace(/[^a-z]/g, '');
        if (v.indexOf('ecommerce') !== -1) return 'ecommerce';
        if (v.indexOf('saas') !== -1) return 'saas';
        return v || null;
    }

    function answerText(answer) {
        if (!answer) return '';
        var value = answer.value;
        if (Array.isArray(value)) value = value.join(' ');
        return value == null ? '' : String(value).trim();
    }

    function getHeroSection() {
        var nameEl = document.querySelector('h1 [data-vwo="name"]');
        return (nameEl && nameEl.closest('section')) ||
            document.querySelector('main section');
    }

    function personalizeName() {
        var name = localStorage.getItem(NAME_KEY);
        if (!name) return;

        document
            .querySelectorAll('[data-vwo="name"]')
            .forEach(function (element) {
                if (element.textContent !== name) {
                    element.textContent = name;
                }
            });
    }

    function personalizeHero() {
        var hero = getHeroSection();
        if (!hero) return;

        var theme = INDUSTRY_THEMES[localStorage.getItem(INDUSTRY_KEY)];
        var overlay = hero.querySelector(':scope > .absolute.inset-0');

        if (!theme) {
            // Unknown or no industry: put back the original styling.
            hero.style.removeProperty('background-color');
            if (overlay) overlay.style.removeProperty('background-image');
            return;
        }

        hero.style.setProperty('background-color', theme.base, 'important');
        if (overlay) {
            overlay.style.setProperty(
                'background-image',
                'linear-gradient(to bottom right, ' + theme.glow + ', transparent 60%, rgba(0, 0, 0, 0.35))',
                'important'
            );
        }
    }

    function personalizePage() {
        personalizeName();
        personalizeHero();
    }

    window.VWO = window.VWO || [];

    window.VWO.push([
        'onSurveyAnswerSubmitted',
        function (data) {

            if (!data || !data.answers || !data.answers.length) {
                return;
            }

            function saveName(text) {
                localStorage.setItem(NAME_KEY, text);
                console.log('VWO personalization name saved:', text);
            }

            function saveIndustry(text) {
                var industry = normalizeIndustry(text);
                if (!industry) return;
                localStorage.setItem(INDUSTRY_KEY, industry);
                console.log('VWO personalization industry saved:', industry);
            }

            if (data.answers.length >= 2) {
                // Both questions submitted together: 1st = name, 2nd = industry.
                var nameText = answerText(data.answers[0]);
                var industryText = answerText(data.answers[1]);
                if (nameText) saveName(nameText);
                if (industryText) saveIndustry(industryText);
            } else {
                // One answer per event: an answer naming a known industry is
                // the industry; anything else is the name.
                var text = answerText(data.answers[0]);
                if (!text) return;
                if (INDUSTRY_THEMES[normalizeIndustry(text)]) {
                    saveIndustry(text);
                } else {
                    saveName(text);
                }
            }

            personalizePage();
        }
    ]);

    // The site is a single-page app: the hero is re-rendered when visitors
    // navigate back to the home page, so re-apply whenever the page changes.
    var scheduled = false;
    new MutationObserver(function () {
        if (scheduled) return;
        scheduled = true;
        setTimeout(function () {
            scheduled = false;
            personalizePage();
        }, 30);
    }).observe(document.documentElement, { childList: true, subtree: true });

    personalizePage();

})();
