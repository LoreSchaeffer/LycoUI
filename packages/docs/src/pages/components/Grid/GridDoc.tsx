import './GridDoc.scss';
import React from 'react';
import {DocTemplate} from "../../../components/DocTemplate.tsx";
import {apiConfig} from "./api.tsx";

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});
const rawSources = import.meta.glob('./examples/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true
});

const GridDoc: React.FC = () => {
    return (
        <DocTemplate
            title={"Grid System"}
            description={<p>A responsive 12-column grid system built on CSS Flexbox for building layouts of all shapes and sizes.</p>}
            a11yNotes="Layout grids are purely presentational and use generic DOM elements by default."
            exampleModules={exampleModules}
            rawSources={rawSources}
            apiConfig={apiConfig}
            extraSections={[{
                title: 'How it works',
                description: (
                    <>
                        <p className="text-secondary mb-4">
                            Lyco UI’s grid system uses a series of containers, rows, and columns to layout and align content. It’s built with flexbox and is fully responsive.
                        </p>
                        <ul className="text-secondary mb-6" style={{paddingLeft: 'var(--spacing-6)'}}>
                            <li className="mb-2"><strong>Rows are wrappers for columns.</strong> Place them directly in any container or add <code>.grid-container</code> around your rows for half a gutter of padding at each edge.</li>
                            <li className="mb-2"><strong>Columns use 12 tracks per row.</strong> For example, use <code>.col-6</code> or <code>.col-md-4</code> to control the number of tracks a column occupies.
                            </li>
                            <li className="mb-2"><strong>Gutters are powered by spacing tokens.</strong> The default gap uses <code>var(--spacing-4)</code>. Set <code>--gutter-x</code> or <code>--gutter-y</code> on a row to adjust its spacing.</li>
                        </ul>
                    </>
                ),
                order: -1
            }]}
        />
    );
};

export default GridDoc;
