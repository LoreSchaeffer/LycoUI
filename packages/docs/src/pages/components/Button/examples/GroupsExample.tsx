import {Button, ButtonGroup} from '@loreschaeffer/lyco-ui';
import {PiFloppyDiskBold, PiPlusBold, PiTrashBold} from "react-icons/pi";

export const title = 'Button Groups';
export const description = <p>Use <code>responsive</code> in React or <code>.btn-group-responsive</code> in HTML to stack a horizontal group on small screens.</p>;
export const order = 6;

export const vanillaHtml = `
<div class="d-flex flex-wrap gap-4 align-items-start">
<div class="btn-group btn-group-responsive" role="group" aria-label="View actions">
    <button class="btn btn-primary">Left</button>
    <button class="btn btn-primary">Middle</button>
    <button class="btn btn-primary">Right</button>
</div>

<div class="btn-group-vertical" role="group" aria-label="Record actions">
    <button class="btn btn-primary"><svg>...</svg> Add User</button>
    <button class="btn btn-primary"><svg>...</svg> Save Record</button>
    <button class="btn btn-danger"><svg>...</svg> Delete</button>
</div>
</div>
`;

export default function GroupsExample() {
    return (
        <div className="d-flex flex-wrap gap-4 align-items-start">
            <ButtonGroup responsive aria-label="View actions">
                <Button>Left</Button>
                <Button>Middle</Button>
                <Button>Right</Button>
            </ButtonGroup>

            <ButtonGroup orientation="vertical" aria-label="Record actions">
                <Button iconStart={<PiPlusBold/>}>Add User</Button>
                <Button iconStart={<PiFloppyDiskBold/>}>Save Record</Button>
                <Button variant="danger" iconStart={<PiTrashBold/>}>Delete</Button>
            </ButtonGroup>
        </div>
    );
}
