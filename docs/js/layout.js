// Allt som är lika på alla sidor: sidhuvud, "nästa projekt", sidfot och lightbox.
// Ordningen här styr "Next project". Ett nytt projekt läggs till med en ny rad: ['filnamn i case/', 'Namn']
const PROJECTS = [
  ['fagerhult', 'Fagerhult'],
  ['intermercato', 'Intermercato'],
  ['solhaga', 'Solhaga'],
  ['mpbolagen', 'MP Bolagen'],
  ['boklok', 'BoKlok'],
  ['wexiodisk', 'Wexiodisk'],
  ['osterlin', 'Österlin'],
  ['easylaser', 'Easy-Laser'],
  ['tetrapak-rigging', 'Tetra Pak Advanced Rigging'],
  ['tetrapak-cad-to-mesh', 'Tetra Pak CAD to Mesh'],
  ['hildingottosson', 'Hilding Ottosson'],
];

(() => {
  document.documentElement.classList.add('js');
  const here = document.currentScript, base = here.getAttribute('src').replace('js/layout.js', '');
  const home = base === '' ? '' : base + 'index.html'; // tomt på startsidan
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

  here.insertAdjacentHTML('afterend', `
    ${home ? '' : '<a class="skip" href="#work">Skip to work</a>'}
    <header class="top">
      <a class="brand" href="${home || '#home'}">Johan Billing</a>
      <nav aria-label="Main">
        <a href="${home}#work">Work</a>
        <a href="${home}#contact">Contact</a>
      </nav>
    </header>`);

  // Anropas av main.js när resten av sidan är inläst
  window.finishLayout = () => {
    const page = document.querySelector('main');
    if (home) {
      const file = decodeURIComponent(location.pathname).split('/').pop().replace(/\.html$/, '');
      const [slug, name] = PROJECTS[(PROJECTS.findIndex(p => p[0] === file) + 1) % PROJECTS.length];
      page.insertAdjacentHTML('afterbegin', `<a class="back" href="${home}#work">${svg('M20 12H4m7-7-7 7 7 7')}All work</a>`);
      page.insertAdjacentHTML('afterend', `
        <a class="next" href="${slug}.html"><span><small>Next project</small><b>${name}</b></span>${svg('M4 12h16m-7-7 7 7-7 7')}</a>`);
    }
    document.body.insertAdjacentHTML('beforeend', `
      <footer class="foot"><span>Johan Billing</span><a href="#">Back to top</a></footer>
      <dialog id="lightbox" aria-label="Media viewer">
        <div class="lb-stage"></div>
        <div class="lb-bar"><p class="lb-caption"></p><button class="lb-full" type="button" hidden>${svg('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5')}Fullscreen</button><span class="lb-count"></span></div>
        <button class="lb-btn lb-close" type="button" aria-label="Close">${svg('M5 5l14 14M19 5 5 19')}</button>
        <button class="lb-btn lb-prev" type="button" aria-label="Previous">${svg('M15 4l-8 8 8 8')}</button>
        <button class="lb-btn lb-next" type="button" aria-label="Next">${svg('M9 4l8 8-8 8')}</button>
      </dialog>`);
  };
})();
