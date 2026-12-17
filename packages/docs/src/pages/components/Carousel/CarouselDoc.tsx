import {DocTemplate} from '../../../components/DocTemplate';
import {apiConfig} from './api';

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});
const rawSources = import.meta.glob('./examples/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true,
});

export default function CarouselDoc() {
    return (
        <DocTemplate
            title="Carousel"
            description={<>
                <p>Carousel uses CSS Scroll Snap for native swipe and scrolling.</p>
                <p>In HTML, add <code>data-lyco-carousel</code> and write one <code>.carousel-slide</code> (or <code>data-lyco-carousel-slide</code>, optionally inside <code>data-lyco-carousel-track</code>) per item. The bundle creates the track and navigation as needed, normalizes classes, and emits <code>lyco:carousel-change</code> with <code>event.detail.index</code>. Use <code>data-infinite="true"</code> to loop and <code>data-show-arrows="false"</code> or <code>data-show-dots="false"</code> to hide controls.</p>
                <p>To supply custom controls, use arrow buttons with <code>.carousel-arrow-prev</code> and <code>.carousel-arrow-next</code>. In <code>.carousel-dots</code>, use <code>.carousel-dot</code> buttons with zero-based <code>data-index</code> values. The bundle connects the authored controls and fills any empty positions.</p>
            </>}
            a11yNotes={`Implements the WAI-ARIA Carousel pattern. Includes \`aria-roledescription="carousel"\`, with each slide having \`aria-roledescription="slide"\`. Supports Left/Right arrow keys (respecting RTL and ignoring nested inputs/controls), while navigation buttons are explicitly labeled.`}
            exampleModules={exampleModules}
            rawSources={rawSources}
            apiConfig={apiConfig}
        />
    );
}
