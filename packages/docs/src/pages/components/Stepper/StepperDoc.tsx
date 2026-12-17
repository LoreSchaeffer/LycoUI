import React from 'react';
import {DocTemplate} from "../../../components/DocTemplate.tsx";
import {apiConfig} from "./api.tsx";

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});
const rawSources = import.meta.glob('./examples/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true
});

const StepperDoc: React.FC = () => {
    return (
        <DocTemplate
            title="Stepper"
            description={<p>The Stepper component displays progress through a multi-step process or wizard. It supports horizontal and vertical layouts and indicates the current, completed, and upcoming steps. In HTML, set <code>data-active-step="N"</code> on <code>&lt;ol class="stepper"&gt;</code> so the bundle updates <code>.is-active</code>, <code>.is-completed</code>, <code>aria-current="step"</code>, and completion labels automatically.</p>}
            importCode="import { Stepper } from '@loreschaeffer/lyco-ui';"
            a11yNotes={`Uses semantic \`<ol>\` steps. Completed steps automatically prepend a \`.visually-hidden\` ("Completed: ") prefix for screen readers, while the active step sets \`aria-current="step"\`.`}
            exampleModules={exampleModules}
            rawSources={rawSources}
            apiConfig={apiConfig}
        />
    );
};

export default StepperDoc;
