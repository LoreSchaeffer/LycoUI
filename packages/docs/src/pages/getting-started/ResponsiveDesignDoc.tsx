import React from 'react';
import {Alert, Badge, breakpoints, Code, Table, TableBody, TableCell, TableHead, TableRow} from '@loreschaeffer/lyco-ui';

const ResponsiveDesignDoc: React.FC = () => {
    return (
        <article className="mb-10">
            <h1 className="mb-8">Responsive Design</h1>

            <Alert variant="info" className="mb-6">
                LycoUI provides a set of global utility classes to quickly adjust layout, spacing, and typography without writing custom CSS. These are especially useful for Vanilla HTML consumers.
            </Alert>

            <section className="mb-10">
                <h2 className="mt-12 mb-6">Responsive Modifiers</h2>
                <p className="text-secondary mb-4">
                    Many utilities for layout, sizing, and spacing can be conditionally applied at specific breakpoints using our responsive prefixes.
                </p>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell isHeader>Prefix</TableCell>
                            <TableCell isHeader>Minimum Width</TableCell>
                            <TableCell isHeader>Example</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        <TableRow>
                            <TableCell><Badge variant="secondary">sm:</Badge></TableCell>
                            <TableCell>{breakpoints.sm}</TableCell>
                            <TableCell><Code inline language="css">sm:d-flex</Code></TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell><Badge variant="secondary">md:</Badge></TableCell>
                            <TableCell>{breakpoints.md}</TableCell>
                            <TableCell><Code inline language="css">md:gap-4</Code></TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell><Badge variant="secondary">lg:</Badge></TableCell>
                            <TableCell>{breakpoints.lg}</TableCell>
                            <TableCell><Code inline language="css">lg:w-100</Code></TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell><Badge variant="secondary">xl:</Badge></TableCell>
                            <TableCell>{breakpoints.xl}</TableCell>
                            <TableCell><Code inline language="css">xl:flex-row</Code></TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell><Badge variant="secondary">xxl:</Badge></TableCell>
                            <TableCell>{breakpoints.xxl}</TableCell>
                            <TableCell><Code inline language="css">xxl:p-8</Code></TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </section>
            <section className="mb-10">
                <h2 className="mt-12 mb-6">JavaScript Breakpoints Export</h2>
                <p className="text-secondary mb-4">
                    The same Sass breakpoint values are exported as <Code inline>breakpoints</Code> from <Code inline>@loreschaeffer/lyco-ui</Code> so <Code inline>matchMedia</Code> queries stay aligned with CSS rules.
                </p>
                <Code language="ts" inline={false}>
                    {`import { breakpoints } from '@loreschaeffer/lyco-ui';

const isDesktop = window.matchMedia(\`(min-width: \${breakpoints.md})\`).matches;`}
                </Code>
            </section>

            <section className="mb-10">
                <h2 className="mt-12 mb-6">Coarse Pointers &amp; Reduced Motion</h2>
                <p className="text-secondary mb-4">
                    Interactive controls preserve compact desktop heights while automatically expanding minimum target sizes (<Code inline>--control-min-target: 2.75rem</Code> / 44 px) under <Code inline>@media (pointer: coarse)</Code>.
                </p>
                <p className="text-secondary mb-4">
                    Under <Code inline>@media (prefers-reduced-motion: reduce)</Code>, the stylesheet zeroes all <Code inline>--duration-*</Code> tokens on <Code inline>:root</Code>, disables keyframe animations across spinners, toasts, and overlays, and sets carousel scrolling to <Code inline>auto</Code>.
                </p>
            </section>
        </article>
    );
};

export default ResponsiveDesignDoc;
