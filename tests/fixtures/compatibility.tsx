import {createRoot} from 'react-dom/client';
import {Carousel} from '@loreschaeffer/lyco-ui';
import {initLycoUI} from '@loreschaeffer/lyco-ui/vanilla';
import '@loreschaeffer/lyco-ui/style.css';

export function mountCarousels() {
    const react = document.body.appendChild(document.createElement('div'));
    createRoot(react).render(<Carousel aria-label="React carousel" infinite>
        <button type="button">Edit first</button>
        <button type="button">Edit second</button>
    </Carousel>);
    const vanilla = document.body.appendChild(document.createElement('div'));
    vanilla.innerHTML = `<section class="carousel" data-lyco-carousel data-infinite="true" aria-label="HTML carousel">
        <div class="carousel-slide"><button type="button">Edit first</button></div>
        <div class="carousel-slide"><button type="button">Edit second</button></div>
    </section>`;
    initLycoUI(vanilla);
}
