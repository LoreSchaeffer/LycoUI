import React from 'react';
import {TreeItem, TreeView} from '@loreschaeffer/lyco-ui';

export const title = 'Basic TreeView';
export const description = 'A simple folder/file explorer demonstrating infinite nesting and accessibility.';
export const order = 1;

export const vanillaHtml = `
<ul data-lyco-treeview aria-label="Project files">
  <li id="src" data-lyco-expanded>src
    <ul>
      <li id="components">components
        <ul>
          <li id="button">Button.tsx</li>
          <li id="input">Input.tsx</li>
        </ul>
      </li>
      <li id="index">index.ts</li>
    </ul>
  </li>
  <li id="public">public
    <ul><li id="favicon">favicon.ico</li></ul>
  </li>
  <li id="package">package.json</li>
</ul>
`;

const BasicTreeView = () => {
    return (
        <TreeView aria-label="Project files" style={{maxWidth: '300px'}}>
            <TreeItem id="src" label="src" defaultExpanded>
                <TreeItem id="components" label="components">
                    <TreeItem id="button" label="Button.tsx"/>
                    <TreeItem id="input" label="Input.tsx"/>
                </TreeItem>
                <TreeItem id="styles" label="styles">
                    <TreeItem id="global" label="global.scss"/>
                </TreeItem>
                <TreeItem id="utils" label="utils">
                    <TreeItem id="helpers" label="helpers.ts"/>
                </TreeItem>
                <TreeItem id="index" label="index.ts"/>
            </TreeItem>
            <TreeItem id="public" label="public">
                <TreeItem id="favicon" label="favicon.ico"/>
                <TreeItem id="robots" label="robots.txt"/>
            </TreeItem>
            <TreeItem id="package" label="package.json"/>
        </TreeView>
    );
};

export default BasicTreeView;
