/**
 * Clefling on any website:
 *
 *   <script src="https://dansaren.github.io/clefling/embed.js" async></script>
 *   <clef-ling start="lesson/first-three" theme="light"></clef-ling>
 *
 * The app runs in a frame, so it can neither read nor disturb the page around it.
 * Finished lessons arrive as "clefling-complete" events on the element.
 */
(() => {
  const base = new URL('./', document.currentScript.src);

  class Clefling extends HTMLElement {
    static observedAttributes = ['start', 'theme'];
    #frame;
    #listen = (event) => {
      if (event.source !== this.#frame?.contentWindow || event.data?.source !== 'clefling') return;
      const { type, height, lesson, title, accuracy, stars } = event.data;
      if (type === 'height' && !this.hasAttribute('fixed'))
        this.#frame.style.height = `${Math.max(480, Math.min(Number(height) || 0, 6000))}px`;
      if (type === 'complete')
        this.dispatchEvent(new CustomEvent('clefling-complete', { bubbles: true, detail: { lesson, title, accuracy, stars } }));
    };

    connectedCallback() {
      if (!this.shadowRoot) {
        this.attachShadow({ mode: 'open' }).innerHTML =
          '<style>:host{display:block}iframe{display:block;width:100%;height:720px;border:0;border-radius:14px}:host([fixed]) iframe{height:100%}</style>';
        this.#frame = document.createElement('iframe');
        this.#frame.title = 'Clefling: learn to read music';
        this.#frame.loading = 'lazy';
        this.#frame.allow = 'autoplay; clipboard-write';
        this.#load();
        this.shadowRoot.append(this.#frame);
      }
      addEventListener('message', this.#listen);
    }

    disconnectedCallback() {
      removeEventListener('message', this.#listen);
    }

    attributeChangedCallback() {
      if (this.#frame) this.#load();
    }

    #load() {
      const url = new URL(base);
      const theme = this.getAttribute('theme');
      if (theme) url.searchParams.set('theme', theme);
      url.hash = `/${this.getAttribute('start') ?? ''}`;
      this.#frame.src = url.href;
    }
  }

  if (!customElements.get('clef-ling')) customElements.define('clef-ling', Clefling);
})();
