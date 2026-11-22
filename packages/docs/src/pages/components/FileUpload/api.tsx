import type {PropDefinition} from '../../../components/api-reference/ApiReference.tsx';

export const fileUploadProps: PropDefinition[] = [
    {name: 'variant', type: 'FullVariant', defaultValue: "'primary'", description: 'Semantic color variant for the dropzone.'},
    {name: 'onDropFiles', type: "(files: File[], source: 'picker' | 'drop') => void", description: 'Called once per selection with accepted files and its source. Called for dropped files even when the browser cannot update the native input.'},
    {name: 'onDragStateChange', type: '(isDragActive: boolean) => void', description: 'Called when the drag state changes.'},
    {name: 'children', type: 'React.ReactNode', description: 'Custom content rendered inside the dropzone.'},
    {name: 'multiple', type: 'boolean', defaultValue: 'false', description: 'Allows several files in the picker and dropzone. Otherwise only the first accepted file is kept.'},
    {name: 'accept', type: 'string', description: 'Comma-separated file extensions and MIME types used to filter picked and dropped files.'},
    {name: 'disabled', type: 'boolean', defaultValue: 'false', description: 'Inherited native file-input prop.'},
];

export const apiConfig = [{name: 'FileUpload Props', data: fileUploadProps}];
