import React, {useState, type CSSProperties} from 'react';
import {createRoot} from 'react-dom/client';
import '@loreschaeffer/lyco-ui/style.css';
import {Carousel, Code, ImageViewer, Pagination, Video} from '@loreschaeffer/lyco-ui';

function picture(color: string) {
    return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="${color}"/></svg>`)}`;
}

const images = [
    {id: 'first', alt: 'Coast dawn', url: picture('teal')},
    {id: 'second', alt: 'Blue lake', url: picture('steelblue')},
];
const longCode = Array.from({length: 35}, (_, index) => `const example${index} = "${'Long code line '.repeat(18)}";`).join('\n');

function DataMediaContracts() {
    const [open, setOpen] = useState(false);
    const [page, setPage] = useState(2);
    const [slides, setSlides] = useState<number[]>([]);
    return <>
        <Code editable code={longCode} style={{'--lyco-code-editor-max-height': '10rem'} as CSSProperties}/>
        <Carousel aria-label="React slides" onSlideChange={index => setSlides(current => [...current, index])}>
            <input aria-label="In-slide control"/><p>Second</p><p>Third</p>
        </Carousel>
        <output id="react-slides">{slides.join(',')}</output>
        <Pagination variant="compact" currentPage={page} totalPages={4} onChange={setPage}/>
        <button type="button" onClick={(event) => { event.currentTarget.focus(); setOpen(true); }}>Open React gallery</button>
        <ImageViewer images={images} isOpen={open} onClose={() => setOpen(false)}/>
        <Video src="data:text/html;charset=utf-8,%3Cbody%20style%3D%22margin%3A0%3Bbackground%3A%23111%22%3E%3C%2Fbody%3E"
               title="Local video preview" aspectRatio="16 / 9"/>
    </>;
}

createRoot(document.querySelector('#data-media-root')!).render(<DataMediaContracts/>);
