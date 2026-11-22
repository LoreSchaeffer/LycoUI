export type FileUploadSource = 'picker' | 'drop';

export interface FileUploadDetail {
    files: File[];
    source: FileUploadSource;
    inputSynced: boolean;
}

const dropChanges = new WeakSet<Event>();

function acceptedFiles(input: HTMLInputElement, fileList: FileList): File[] {
    const accept = input.accept.toLowerCase().split(',').map(token => token.trim()).filter(Boolean);
    const files = Array.from(fileList).filter(file => accept.length === 0 || accept.some(token => {
        if (token.startsWith('.')) return file.name.toLowerCase().endsWith(token);
        const mime = file.type.toLowerCase();
        return token.endsWith('/*') ? mime.startsWith(token.slice(0, -1)) : mime === token;
    }));
    return input.multiple ? files : files.slice(0, 1);
}

function setInputFiles(input: HTMLInputElement, files: File[], original: FileList): boolean {
    try {
        if (files.length === original.length) {
            input.files = original;
        } else {
            const Transfer = input.ownerDocument.defaultView?.DataTransfer ?? globalThis.DataTransfer;
            if (!Transfer) return false;
            const transfer = new Transfer();
            files.forEach(file => transfer.items.add(file));
            input.files = transfer.files;
        }
        const assigned = input.files;
        return assigned !== null && assigned.length === files.length && files.every((file, index) => assigned[index] === file);
    } catch {
        return false;
    }
}

export function selectDroppedFiles(input: HTMLInputElement, original: FileList): FileUploadDetail {
    const files = acceptedFiles(input, original);
    const inputSynced = files.length > 0 && setInputFiles(input, files, original);
    return {files, source: 'drop', inputSynced};
}

export function selectPickedFiles(input: HTMLInputElement): FileUploadDetail {
    const original = input.files;
    const files = original ? acceptedFiles(input, original) : [];
    const inputSynced = !original || files.length === original.length || (files.length > 0 && setInputFiles(input, files, original));
    if (!inputSynced) input.value = '';
    return {files, source: 'picker', inputSynced};
}

export function dispatchDropChange(input: HTMLInputElement): void {
    const FileChange = input.ownerDocument.defaultView?.Event ?? Event;
    const event = new FileChange('change', {bubbles: true});
    dropChanges.add(event);
    input.dispatchEvent(event);
}

export function isDropChange(event: Event): boolean {
    return dropChanges.has(event);
}
