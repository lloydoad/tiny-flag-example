class WikipediaRabbithole {
    constructor() {
        this.apiUrl = 'https://en.wikipedia.org/w/api.php';
        this.init();
    }

    init() {
        const generateBtn = document.getElementById('generateBtn');
        const articleInput = document.getElementById('articleInput');

        generateBtn.addEventListener('click', () => this.handleGenerate());
        articleInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleGenerate();
            }
        });
    }

    async handleGenerate() {
        const input = document.getElementById('articleInput').value.trim();

        if (!input) {
            this.showError('Please enter a Wikipedia article title');
            return;
        }

        this.showLoading();
        this.hideError();
        this.clearPanels();

        try {
            const articleTitle = this.extractArticleTitle(input);
            const articleData = await this.fetchWikipediaArticle(articleTitle);
            const panels = this.extractInterestingPanels(articleData);
            this.displayPanels(panels);
        } catch (error) {
            this.showError(error.message);
        } finally {
            this.hideLoading();
        }
    }

    extractArticleTitle(input) {
        // Handle both plain titles and Wikipedia URLs
        if (input.includes('wikipedia.org')) {
            const match = input.match(/wiki\/([^#?]+)/);
            return match ? decodeURIComponent(match[1]) : input;
        }
        return input;
    }

    async fetchWikipediaArticle(title) {
        const params = new URLSearchParams({
            action: 'parse',
            page: title,
            format: 'json',
            origin: '*',
            prop: 'text|sections|displaytitle',
            disableeditsection: 1,
            disabletoc: 1
        });

        const response = await fetch(`${this.apiUrl}?${params}`);
        const data = await response.json();

        if (data.error) {
            throw new Error(`Wikipedia error: ${data.error.info}`);
        }

        if (!data.parse) {
            throw new Error('Article not found');
        }

        return data.parse;
    }

    extractInterestingPanels(articleData) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(articleData.text['*'], 'text/html');
        const sections = articleData.sections || [];

        // Remove unwanted elements
        doc.querySelectorAll('.mw-editsection, .reference, sup, .navbox, .infobox').forEach(el => el.remove());

        const panels = [];
        const processedSections = new Set();

        // Get introduction first
        const intro = this.extractIntroduction(doc);
        if (intro) {
            panels.push({
                title: articleData.displaytitle || articleData.title,
                content: intro,
                number: 1,
                type: 'introduction'
            });
            processedSections.add('introduction');
        }

        // Score and rank sections
        const scoredSections = sections
            .filter(section => {
                // Filter out unwanted sections
                const title = section.line.toLowerCase();
                const excludeTerms = ['references', 'external links', 'see also', 'notes', 'bibliography', 'further reading'];
                return !excludeTerms.some(term => title.includes(term));
            })
            .map(section => ({
                ...section,
                score: this.scoreSection(section, doc)
            }))
            .sort((a, b) => b.score - a.score);

        // Extract content from top-scored sections
        for (const section of scoredSections) {
            if (panels.length >= 6) break;

            const content = this.extractSectionContent(doc, section);
            if (content && content.length > 100) {
                panels.push({
                    title: section.line,
                    content: this.summarizeText(content),
                    number: panels.length + 1,
                    type: 'section'
                });
                processedSections.add(section.line);
            }
        }

        // If we don't have enough panels, extract from remaining paragraphs
        if (panels.length < 6) {
            const paragraphs = Array.from(doc.querySelectorAll('p'))
                .map(p => p.textContent.trim())
                .filter(text => text.length > 150);

            for (let i = 0; i < paragraphs.length && panels.length < 6; i++) {
                if (!this.isDuplicateContent(paragraphs[i], panels)) {
                    panels.push({
                        title: `Interesting Fact ${panels.length + 1}`,
                        content: this.summarizeText(paragraphs[i]),
                        number: panels.length + 1,
                        type: 'fact'
                    });
                }
            }
        }

        return panels.slice(0, 6);
    }

    extractIntroduction(doc) {
        const paragraphs = [];
        const firstHeading = doc.querySelector('h2');

        let currentElement = doc.querySelector('p');
        while (currentElement && currentElement !== firstHeading) {
            if (currentElement.tagName === 'P') {
                const text = currentElement.textContent.trim();
                if (text.length > 50) {
                    paragraphs.push(text);
                }
            }
            currentElement = currentElement.nextElementSibling;
            if (paragraphs.join(' ').length > 500) break;
        }

        return this.summarizeText(paragraphs.join(' '));
    }

    extractSectionContent(doc, section) {
        const sectionId = section.anchor;
        const heading = doc.getElementById(sectionId);

        if (!heading) return '';

        const content = [];
        let currentElement = heading.nextElementSibling;

        while (currentElement) {
            const tagName = currentElement.tagName;

            if (tagName && tagName.match(/^H[1-6]$/)) {
                break;
            }

            if (tagName === 'P') {
                const text = currentElement.textContent.trim();
                if (text.length > 30) {
                    content.push(text);
                }
            }

            currentElement = currentElement.nextElementSibling;

            if (content.join(' ').length > 800) break;
        }

        return content.join(' ');
    }

    scoreSection(section, doc) {
        let score = 0;
        const title = section.line.toLowerCase();

        // Prefer certain types of sections
        const interestingTerms = [
            'history', 'origin', 'discovery', 'theory', 'mechanism',
            'characteristics', 'properties', 'impact', 'significance',
            'controversy', 'mystery', 'unusual', 'unique', 'notable'
        ];

        interestingTerms.forEach(term => {
            if (title.includes(term)) score += 10;
        });

        // Prefer level 2 headings (more important)
        if (section.level === '2') score += 5;

        // Prefer sections with substantial content
        const content = this.extractSectionContent(doc, section);
        if (content.length > 200) score += 5;
        if (content.length > 400) score += 5;

        return score;
    }

    summarizeText(text) {
        // Simple summarization: extract most relevant sentences
        if (text.length <= 300) return text;

        const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];

        // Take first 2-3 sentences or until we reach ~250 characters
        let summary = '';
        for (const sentence of sentences) {
            if (summary.length + sentence.length > 300) break;
            summary += sentence;
            if (summary.length > 150 && sentences.indexOf(sentence) >= 1) break;
        }

        return summary.trim() || sentences[0];
    }

    isDuplicateContent(text, panels) {
        return panels.some(panel => {
            const similarity = this.calculateSimilarity(text, panel.content);
            return similarity > 0.7;
        });
    }

    calculateSimilarity(text1, text2) {
        const words1 = new Set(text1.toLowerCase().split(/\s+/));
        const words2 = new Set(text2.toLowerCase().split(/\s+/));

        const intersection = new Set([...words1].filter(word => words2.has(word)));
        const union = new Set([...words1, ...words2]);

        return intersection.size / union.size;
    }

    displayPanels(panels) {
        const container = document.getElementById('panelsContainer');
        container.innerHTML = '';

        panels.forEach(panel => {
            const panelEl = document.createElement('div');
            panelEl.className = 'panel';
            panelEl.innerHTML = `
                <div class="panel-header">
                    <div class="panel-title">${this.escapeHtml(panel.title)}</div>
                    <div class="panel-number">Panel ${panel.number} of 6</div>
                </div>
                <div class="panel-image">
                    Image placeholder (to be generated)
                </div>
                <div class="panel-content">
                    <p>${this.escapeHtml(panel.content)}</p>
                </div>
            `;
            container.appendChild(panelEl);
        });
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showLoading() {
        document.getElementById('loading').classList.remove('hidden');
    }

    hideLoading() {
        document.getElementById('loading').classList.add('hidden');
    }

    showError(message) {
        const errorEl = document.getElementById('error');
        errorEl.textContent = message;
        errorEl.classList.remove('hidden');
    }

    hideError() {
        document.getElementById('error').classList.add('hidden');
    }

    clearPanels() {
        document.getElementById('panelsContainer').innerHTML = '';
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    new WikipediaRabbithole();
});
