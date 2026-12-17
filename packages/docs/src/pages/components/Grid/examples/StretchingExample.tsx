import {Col, Row} from '@loreschaeffer/lyco-ui';

export const title = 'Column stretching';
export const description = <p>The <code>stretch</code> prop transforms the column into a flex container, automatically forcing any direct child element to grow and fill the vertical space.</p>;
export const order = 5;

export const vanillaHtml = `
<div class="grid-container">
  <div class="row">
      <div class="col col-6">
          <div class="col-example" style="height: 150px;">Fixed height content</div>
      </div>
      <div class="col col-6 col-stretch">
          <div class="col-example" style="background-color: var(--color-primary-dim); border-color: var(--color-primary);">I automatically stretch to fill the 150px height dictacted by my sibling.</div>
      </div>
  </div>
</div>
`;

export default function StretchingExample() {
    return (
        <div className="grid-container">
            <Row>
                <Col span={6}>
                    <div className={'col-example'} style={{height: '150px'}}>Fixed height content</div>
                </Col>
                <Col span={6} stretch>
                    <div className={'col-example'} style={{
                        backgroundColor: 'var(--color-primary-dim)',
                        borderColor: 'var(--color-primary)'
                    }}>
                        I automatically stretch to fill the 150px height dictacted by my sibling.
                    </div>
                </Col>
            </Row>
        </div>
    );
}
