export const title = 'Provider Setup';
export const description = <p>To use the global Context Menu system, you must wrap your application (or the specific subtree where you want menus to work) in the <code>&lt;ContextMenuProvider&gt;</code>. This handles the rendering Portal
    and global escape/click-away events.</p>;
export const order = 1;

export const vanillaHtml = `
<button type="button" class="btn" style="overflow-wrap:anywhere" data-lyco-toggle="context-menu" data-lyco-target="#context-menu-provider-example">Open actions with right-click or Shift+F10</button>
<ul id="context-menu-provider-example" class="context-menu" role="menu" hidden tabindex="-1">
  <li class="context-menu-item" role="menuitem" data-lyco-command="open">Open</li>
</ul>
`;

export default function ProviderSetupExample() {
    return (
        <div className="w-100 p-4 rounded border border-subtle" style={{backgroundColor: 'var(--color-surface-base)'}}>
      <pre aria-label="Context menu provider code" tabIndex={0} style={{margin: 0, background: 'transparent'}}>
        <code style={{color: 'var(--color-info)'}}>{`import { ContextMenuProvider } from '@loreschaeffer/lyco-ui';

function App() {
  return (
    <ContextMenuProvider>
      <YourApplication />
    </ContextMenuProvider>
  );
}`}</code>
      </pre>
        </div>
    );
}
