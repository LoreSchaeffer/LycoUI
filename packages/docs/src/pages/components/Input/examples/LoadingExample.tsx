import {Col, Input, Row} from '@loreschaeffer/lyco-ui';

const SearchIcon = (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8"/>
        <path d="m21 21-4.3-4.3"/>
    </svg>
);

export const title = 'Loading State';
export const description = <p>Use <code>loading</code> in React or <code>data-loading="true"</code> in HTML. The spinner appears at the end by default. Loading disables editing and excludes this field from form submission while preserving its value. Set <code>data-loading="false"</code> or remove the attribute to end the loading state.</p>;
export const order = 7;

export const vanillaHtml = `
<div class="mb-4">
  <input class="input-custom" type="text" data-label="Search" data-loading="true" data-spinner-placement="start">
</div>
<div class="mb-4">
  <input class="input-custom" type="text" data-label="Request" data-loading="true">
</div>
<div class="mb-4">
  <input class="input-custom" type="text" data-label="Search" data-loading="true" data-spinner-type="growing" data-variant="success">
</div>
`;

export default function LoadingExample() {
    return (
        <Row>
            <Col span={12} md={6} className="mb-4">
                <div className="text-sm fw-bold mb-2 text-secondary">Loading (Spinner Start)</div>
                <Input
                    iconStart={SearchIcon}
                    loading
                    spinnerPlacement="start"
                    placeholder="Please wait..."
                />
            </Col>
            <Col span={12} md={6} className="mb-4">
                <div className="text-sm fw-bold mb-2 text-secondary">Loading (Spinner End)</div>
                <Input
                    loading
                    placeholder="Please wait..."
                />
            </Col>
            <Col span={12} md={6} className="mb-4">
                <div className="text-sm fw-bold mb-2 text-secondary">Loading (Growing Spinner)</div>
                <Input
                    loading
                    spinnerType="growing"
                    variant="success"
                    placeholder="Please wait..."
                />
            </Col>
        </Row>
    );
}
