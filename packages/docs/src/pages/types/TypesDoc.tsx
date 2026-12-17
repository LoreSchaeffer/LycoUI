import React from 'react';
import { Code, Table, TableBody, TableCell, TableHead, TableRow } from '@loreschaeffer/lyco-ui';

export default function TypesDoc() {
    const getColorBg = (val: string) => {
        if (val === 'white') return 'white';
        return `var(--${val}-500)`;
    };

    const getTextColor = (val: string) => {
        const lightColors = ['yellow', 'lime', 'green', 'cyan', 'white', 'success', 'warning', 'info'];
        return lightColors.includes(val) ? 'var(--neutral-950)' : 'white';
    };

    return (
        <article>
            <h1>Shared Types</h1>
            <div className="text-lead mb-8">
                <p>
                    Lyco UI uses several shared custom TypeScript types to maintain consistency across the component library.
                    Whenever a component's property accepts one of these types, it refers to the exact string literal values defined below.
                </p>
            </div>

            <section className="mb-10" id="component-types">
                <h2 className="mb-4">Component Types</h2>
                <p className="text-secondary mb-4">
                    Public component prop aliases such as <Code inline>FullVariant</Code>, <Code inline>SizeVariant</Code>, <Code inline>SpinnerType</Code>, and <Code inline>SortDirection</Code> are exported from the package entry point.
                </p>
            </section>

            <section className="mb-10" id="context-types">
                <h2 className="mb-4">Context Types</h2>
                <p className="text-secondary mb-4">
                    Context helpers expose typed state and actions for notifications, snackbars, and context menus. Use the provider before calling the corresponding hook.
                </p>
            </section>

            <section className="mb-10" id="polymorphic-types">
                <h2 className="mb-4">Polymorphic Types</h2>
                <p className="text-secondary mb-4">
                    Components that support an <Code inline>as</Code> prop use React&apos;s element-type contract while preserving the component&apos;s own props.
                </p>
                <Code language="tsx" code={'type PolymorphicProps<T extends React.ElementType> = { as?: T };'} />
            </section>

            <section className="mb-10" id="color-variant">
                <h2 className="mb-4">ColorVariant</h2>
                <p className="text-secondary mb-4">
                    The core colors from the design system palette. These directly map to the CSS variables in the theme.
                </p>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell isHeader>Value</TableCell>
                            <TableCell isHeader>Description</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {['red', 'orange', 'amber', 'yellow', 'lime', 'green', 'teal', 'cyan', 'blue', 'indigo', 'purple', 'fuchsia', 'pink', 'white'].map(val => (
                            <TableRow key={val}>
                                <TableCell className="td-prop"><code>'{val}'</code></TableCell>
                                <TableCell className="td-description">
                                    Maps to the <code
                                        style={{
                                            backgroundColor: getColorBg(val),
                                            color: getTextColor(val),
                                            borderRadius: 'var(--radius-sm)',
                                            padding: '0.25rem 0.5rem',
                                            marginInline: '0.25rem'
                                        }}
                                    >
                                        {`--${val}`}
                                    </code> theme palette color.
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </section>

            <section className="mb-10" id="semantic-variant">
                <h2 className="mb-4">SemanticVariant</h2>
                <p className="text-secondary mb-4">
                    Semantic states used for conveying meaning (e.g. success, error, warning).
                </p>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell isHeader>Value</TableCell>
                            <TableCell isHeader>Description</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        <TableRow key="primary">
                            <TableCell className="td-prop"><code>'primary'</code></TableCell>
                            <TableCell className="td-description">
                                Maps to the <code
                                    style={{
                                        backgroundColor: 'var(--color-primary)',
                                        color: 'white',
                                        borderRadius: 'var(--radius-sm)',
                                        padding: '0.25rem 0.5rem',
                                        marginInline: '0.25rem'
                                    }}
                                >--color-primary</code> semantic theme color.
                            </TableCell>
                        </TableRow>
                        <TableRow key="secondary">
                            <TableCell className="td-prop"><code>'secondary'</code></TableCell>
                            <TableCell className="td-description">
                                Maps to the <code
                                    style={{
                                        backgroundColor: 'var(--color-secondary)',
                                        color: 'white',
                                        borderRadius: 'var(--radius-sm)',
                                        padding: '0.25rem 0.5rem',
                                        marginInline: '0.25rem'
                                    }}
                                >--color-secondary</code> semantic theme color.
                            </TableCell>
                        </TableRow>
                        {['success', 'warning', 'danger', 'info'].map(val => (
                            <TableRow key={val}>
                                <TableCell className="td-prop"><code>'{val}'</code></TableCell>
                                <TableCell className="td-description">
                                    Maps to the <code
                                        style={{
                                            backgroundColor: `var(--color-${val})`,
                                            color: getTextColor(val),
                                            borderRadius: 'var(--radius-sm)',
                                            padding: '0.25rem 0.5rem',
                                            marginInline: '0.25rem'
                                        }}
                                    >
                                        --color-{val}
                                    </code> semantic color mapping.
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </section>

            <section className="mb-10" id="full-variant">
                <h2 className="mb-4">FullVariant</h2>
                <p className="text-secondary mb-4">
                    A union type combining both <code>ColorVariant</code> and <code>SemanticVariant</code>. Used by components that support both core palette colors and semantic states.
                </p>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell isHeader>Value</TableCell>
                            <TableCell isHeader>Description</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        <TableRow>
                            <TableCell className="td-prop">
                                <code>
                                    <a href="#color-variant" style={{ color: 'inherit', textDecoration: 'underline' }}>ColorVariant</a> |{' '}
                                    <a href="#semantic-variant" style={{ color: 'inherit', textDecoration: 'underline' }}>SemanticVariant</a>
                                </code>
                            </TableCell>
                            <TableCell className="td-description">Any valid string literal from the ColorVariant or SemanticVariant types.</TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </section>

            <section className="mb-10" id="size-variant">
                <h2 className="mb-4">SizeVariant</h2>
                <p className="text-secondary mb-4">
                    Standard sizing scale used across interactive components like Buttons, Inputs, and Spinners.
                </p>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell isHeader>Value</TableCell>
                            <TableCell isHeader>Description</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        <TableRow><TableCell className="td-prop"><code>'sm'</code></TableCell><TableCell className="td-description">Small size, typically reducing padding and font-size.</TableCell></TableRow>
                        <TableRow><TableCell className="td-prop"><code>'md'</code></TableCell><TableCell className="td-description">Medium (default) size.</TableCell></TableRow>
                        <TableRow><TableCell className="td-prop"><code>'lg'</code></TableCell><TableCell className="td-description">Large size, increasing padding and font-size for higher prominence.</TableCell></TableRow>
                    </TableBody>
                </Table>
            </section>

            <section className="mb-10" id="alignment">
                <h2 className="mb-4">Alignment</h2>
                <p className="text-secondary mb-4">
                    Controls horizontal alignment of content within flex or grid containers.
                </p>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell isHeader>Value</TableCell>
                            <TableCell isHeader>Description</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        <TableRow><TableCell className="td-prop"><code>'start'</code></TableCell><TableCell className="td-description">Aligns content to the beginning of the container.</TableCell></TableRow>
                        <TableRow><TableCell className="td-prop"><code>'center'</code></TableCell><TableCell className="td-description">Centers content horizontally.</TableCell></TableRow>
                        <TableRow><TableCell className="td-prop"><code>'end'</code></TableCell><TableCell className="td-description">Aligns content to the end of the container.</TableCell></TableRow>
                    </TableBody>
                </Table>
            </section>

            <section className="mb-10" id="orientation">
                <h2 className="mb-4">Orientation</h2>
                <p className="text-secondary mb-4">
                    Determines the main axis for flex layouts (e.g. Button Groups).
                </p>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell isHeader>Value</TableCell>
                            <TableCell isHeader>Description</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        <TableRow><TableCell className="td-prop"><code>'horizontal'</code></TableCell><TableCell className="td-description">Lays out children side by side.</TableCell></TableRow>
                        <TableRow><TableCell className="td-prop"><code>'vertical'</code></TableCell><TableCell className="td-description">Lays out children stacked on top of one another.</TableCell></TableRow>
                    </TableBody>
                </Table>
            </section>

            <section className="mb-10" id="breakpoint">
                <h2 className="mb-4">Breakpoint</h2>
                <p className="text-secondary mb-4">
                    Responsive breakpoint keys shared between Sass utilities and the exported <Code inline>breakpoints</Code> map.
                </p>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell isHeader>Value</TableCell>
                            <TableCell isHeader>Minimum Width</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        <TableRow><TableCell className="td-prop"><code>'sm'</code></TableCell><TableCell className="td-description"><code>640px</code></TableCell></TableRow>
                        <TableRow><TableCell className="td-prop"><code>'md'</code></TableCell><TableCell className="td-description"><code>768px</code></TableCell></TableRow>
                        <TableRow><TableCell className="td-prop"><code>'lg'</code></TableCell><TableCell className="td-description"><code>1024px</code></TableCell></TableRow>
                        <TableRow><TableCell className="td-prop"><code>'xl'</code></TableCell><TableCell className="td-description"><code>1280px</code></TableCell></TableRow>
                        <TableRow><TableCell className="td-prop"><code>'xxl'</code></TableCell><TableCell className="td-description"><code>1536px</code></TableCell></TableRow>
                    </TableBody>
                </Table>
            </section>

            <section className="mb-10" id="tooltip-position">
                <h2 className="mb-4">TooltipPosition</h2>
                <p className="text-secondary mb-4">
                    Preferred floating placement for <Code inline>Tooltip</Code>, including logical RTL-aware edges.
                </p>
                <Code language="ts" code={"type TooltipPosition = 'top' | 'bottom' | 'left' | 'right' | 'inline-start' | 'inline-end';"} />
            </section>

            <section className="mb-10" id="alert-close-reason">
                <h2 className="mb-4">AlertCloseReason</h2>
                <p className="text-secondary mb-4">
                    Reason argument passed to React <Code inline>Alert</Code> <Code inline>onClose</Code> and Vanilla <Code inline>lyco:alert-close</Code>.
                </p>
                <Code language="ts" code={"type AlertCloseReason = 'dismiss' | 'timeout';"} />
            </section>

            <section className="mb-10" id="range-tooltip-format">
                <h2 className="mb-4">RangeTooltipFormat</h2>
                <p className="text-secondary mb-4">
                    Locale-aware <Code inline>Intl.NumberFormat</Code> configuration accepted by <Code inline>Range</Code> (<Code inline>tooltipFormat</Code>) and <Code inline>createRangeTooltipFormatter</Code>.
                </p>
                <Code
                    language="ts"
                    code={"type RangeTooltipFormat = { locale?: string } & (\n  | { style?: 'decimal' }\n  | { style: 'percent' }\n  | { style: 'currency'; currency: string }\n  | { style: 'unit'; unit: string }\n);"}
                />
            </section>
        </article>
    );
}
