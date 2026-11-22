import React from 'react';
import {Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger} from '@loreschaeffer/lyco-ui';

export const title = "Basic Dropdown";
export const description = "A simple dropdown menu demonstrating standard interactive items and a separator, using the `asChild` pattern on the trigger.";
export const order = 1;

export const vanillaHtml = `
<div class="dropdown">
  <button type="button" class="btn btn-primary" data-lyco-toggle="dropdown" data-lyco-target="#dropdown-basic-menu">
    Options
  </button>
  <div class="dropdown-menu" id="dropdown-basic-menu" role="menu" hidden>
    <button type="button" class="dropdown-item" role="menuitem" data-lyco-command="profile">Profile</button>
    <button type="button" class="dropdown-item" role="menuitem" data-lyco-command="settings">Settings</button>
    <div class="dropdown-divider" role="separator"></div>
    <button type="button" class="dropdown-item" role="menuitem" data-lyco-command="logout">Logout</button>
  </div>
</div>
`;

export default function BasicExample() {
    return (
        <div style={{paddingBottom: '120px'}}>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="primary">Options</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuItem>Profile</DropdownMenuItem>
                    <DropdownMenuItem>Settings</DropdownMenuItem>
                    <DropdownMenuSeparator/>
                    <DropdownMenuItem>Logout</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
