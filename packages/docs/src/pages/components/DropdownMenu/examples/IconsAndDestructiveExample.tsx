import React from 'react';
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger} from '@loreschaeffer/lyco-ui';
import {FiCopy, FiEdit2, FiMoreVertical, FiTrash2} from 'react-icons/fi';

export const title = "Icons and Destructive Action";
export const description = "Dropdown items can include icons for better visual scannability. Use the `destructive` prop for critical actions. Here we also show a custom icon trigger.";
export const order = 2;

export const vanillaHtml = `
<div class="dropdown">
  <button type="button" class="dropdown-trigger" aria-label="More options" data-lyco-toggle="dropdown" data-lyco-target="#dropdown-icons-menu">
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/>
    </svg>
  </button>
  <div class="dropdown-menu" id="dropdown-icons-menu" role="menu" hidden>
    <button type="button" class="dropdown-item" role="menuitem" data-lyco-command="edit">Edit</button>
    <button type="button" class="dropdown-item" role="menuitem" data-lyco-command="duplicate">Duplicate</button>
    <div class="dropdown-divider" role="separator"></div>
    <button type="button" class="dropdown-item dropdown-item-destructive" role="menuitem" data-lyco-command="delete">Delete</button>
  </div>
</div>
`;

export default function IconsAndDestructiveExample() {
    return (
        <div style={{paddingBottom: '140px'}}>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button aria-label="More options" style={{background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px'}}>
                        <FiMoreVertical size={20}/>
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuItem>
                        <FiEdit2/> Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                        <FiCopy/> Duplicate
                    </DropdownMenuItem>
                    <DropdownMenuSeparator/>
                    <DropdownMenuItem destructive>
                        <FiTrash2/> Delete
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
