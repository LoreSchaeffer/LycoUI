import React from 'react';
import {Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSubMenu, DropdownMenuTrigger} from '@loreschaeffer/lyco-ui';

export const title = "Nested Submenus";
export const description = "A dropdown menu featuring nested submenus. Submenus automatically flip to the left if there isn't enough space on the right.";
export const order = 4;

export const vanillaHtml = `
<button type="button" class="btn btn-base" data-lyco-toggle="dropdown" data-lyco-target="#dropdown-nested-menu">Share</button>
<template id="dropdown-nested-menu">
  <div class="dropdown-menu" role="menu">
    <button type="button" class="dropdown-item" role="menuitem" data-lyco-command="copy">Copy Link</button>
    <div class="dropdown-divider" role="separator"></div>
    <button type="button" class="dropdown-submenu-trigger" role="menuitem" data-lyco-submenu="#dropdown-send-via">Send via...</button>
    <template id="dropdown-send-via">
      <div class="dropdown-submenu-content" role="menu">
        <button type="button" class="dropdown-item" role="menuitem" data-lyco-command="email">Email</button>
        <button type="button" class="dropdown-item" role="menuitem" data-lyco-command="messages">Messages</button>
      </div>
    </template>
    <button type="button" class="dropdown-submenu-trigger" role="menuitem" data-lyco-submenu="#dropdown-social">Social Media</button>
    <template id="dropdown-social">
      <div class="dropdown-submenu-content" role="menu">
        <button type="button" class="dropdown-item" role="menuitem" data-lyco-command="linkedin">LinkedIn</button>
      </div>
    </template>
  </div>
</template>
`;

export default function NestedExample() {
    return (
        <div style={{paddingBottom: '200px'}}>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="primary">Share</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuItem>Copy Link</DropdownMenuItem>
                    <DropdownMenuSeparator/>

                    <DropdownMenuSubMenu title="Send via...">
                        <DropdownMenuItem>Email</DropdownMenuItem>
                        <DropdownMenuItem>Messages</DropdownMenuItem>
                        <DropdownMenuItem>WhatsApp</DropdownMenuItem>
                    </DropdownMenuSubMenu>

                    <DropdownMenuSubMenu title="Social Media">
                        <DropdownMenuItem>Twitter</DropdownMenuItem>
                        <DropdownMenuItem>LinkedIn</DropdownMenuItem>
                    </DropdownMenuSubMenu>

                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
