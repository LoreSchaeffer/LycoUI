import React from 'react';
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from '@loreschaeffer/lyco-ui';

export const title = "Disabled Items";
export const description = "Items can be disabled using the `disabled` prop, which removes their interactivity and adjusts their opacity.";
export const order = 3;

export const vanillaHtml = `
<div class="dropdown">
  <button type="button" class="dropdown-trigger" data-lyco-toggle="dropdown" data-lyco-target="#dropdown-disabled-menu">
    View Options
  </button>
  <div class="dropdown-menu" id="dropdown-disabled-menu" role="menu" hidden>
    <button type="button" class="dropdown-item" role="menuitem" data-lyco-command="view">View Details</button>
    <button type="button" class="dropdown-item is-disabled" role="menuitem" disabled>Edit (No Permission)</button>
  </div>
</div>
`;

export default function DisabledItemsExample() {
    return (
        <div style={{paddingBottom: '100px'}}>
            <DropdownMenu>
                <DropdownMenuTrigger>
                    View Options
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuItem>View Details</DropdownMenuItem>
                    <DropdownMenuItem disabled>Edit (No Permission)</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
