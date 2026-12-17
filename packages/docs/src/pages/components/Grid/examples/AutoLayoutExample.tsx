import {Col, Row} from '@loreschaeffer/lyco-ui';

export const title = 'Auto-layout columns';
export const description = <p>Utilize breakpoint-specific column classes for easy column sizing without an explicit numbered class.</p>;
export const order = 0;

export const vanillaHtml = `
<div class="grid-container">
  <div class="row">
      <div class="col"><div class="col-example">Column 1</div></div>
      <div class="col"><div class="col-example">Column 2</div></div>
      <div class="col"><div class="col-example">Column 3</div></div>
  </div>
</div>
`;

export default function AutoLayoutExample() {
    return (
        <div className="grid-container">
            <Row>
                <Col>
                    <div className={'col-example'}>Column 1</div>
                </Col>
                <Col>
                    <div className={'col-example'}>Column 2</div>
                </Col>
                <Col>
                    <div className={'col-example'}>Column 3</div>
                </Col>
            </Row>
        </div>
    );
}
