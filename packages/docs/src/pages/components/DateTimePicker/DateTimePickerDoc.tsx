import React from 'react';
import {DocTemplate} from '../../../components/DocTemplate.tsx';
import {apiConfig} from './api.tsx';

const exampleModules = import.meta.glob('./examples/*.tsx', {eager: true});

const rawSources = import.meta.glob('./examples/*.tsx', {
    query: '?raw',
    import: 'default',
    eager: true,
});

/**
 * Documentation page for the Date & Time Pickers suite.
 * Covers DatePicker, TimePicker, and DateTimePicker in a single consolidated page.
 */
const DateTimePickerDoc: React.FC = () => {
    return (
        <DocTemplate
            title="Date & Time Pickers"
            description={
                <>
                    <p>
                        A suite of three fully accessible picker components —{' '}
                        <strong>DatePicker</strong>, <strong>TimePicker</strong>, and{' '}
                        <strong>DateTimePicker</strong> — featuring locale-aware formatting,
                        min/max constraints, keyboard navigation, and a shared CSS variable
                        theming system. Each component supports controlled usage via{' '}
                        <code>value</code> / <code>onChange</code>.
                    </p>
                    <p>
                        Use <code>name</code> to submit the confirmed value in React.
                        The form receives <code>YYYY-MM-DD</code>, <code>HH:mm</code>, or <code>YYYY-MM-DDTHH:mm</code>{' '}
                        in local time on both desktop and mobile. In the custom picker, press Enter or leave
                        the field to confirm typed text. Confirm changes in the date-and-time dialog with Apply.
                    </p>
                    <p>
                        Use <code>form</code> to associate a picker outside the form.
                        Reset restores <code>defaultValue</code> (or an empty value) for an uncontrolled picker.
                        For a controlled picker, update <code>value</code> in the form's <code>onReset</code>{' '}
                        handler to reset the selection.
                    </p>
                    <p>
                        In HTML, listen for <code>change</code> on the field or form to handle a confirmed value.
                        Confirming a different value in the picker dispatches <code>input</code> and <code>change</code>.
                        The <code>lyco:picker-change</code> event includes <code>kind</code> and <code>value</code> for
                        manual changes and picker selections. Reset restores the default value without a change event.
                    </p>
                </>
            }
            a11yNotes="Press Alt+Arrow Down on the field to open the Lyco picker. Use the arrow keys to move through the calendar or change the time. Press Escape to close the picker and return focus to the field."
            exampleModules={exampleModules}
            rawSources={rawSources}
            apiConfig={apiConfig}
        />
    );
};

export default DateTimePickerDoc;
