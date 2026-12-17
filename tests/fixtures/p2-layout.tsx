import {createRoot} from 'react-dom/client';
import {Button, ButtonGroup, Col, Row, Timeline, TimelineItem} from '@loreschaeffer/lyco-ui';
import '@loreschaeffer/lyco-ui/style.css';

createRoot(document.querySelector('#react-layout')!).render(<>
    <ButtonGroup responsive aria-label="React actions">
        <Button size="sm">Previous record</Button>
        <Button size="sm">Save changes</Button>
        <Button size="sm">Publish record</Button>
    </ButtonGroup>
    <Row data-testid="grid">
        <Col span={6}><Row data-testid="nested"><Col span={6}>A</Col><Col span={6}>B</Col></Row></Col>
        <Col span={6}>C</Col>
    </Row>
    <Timeline align="right">
        <TimelineItem title="First event" />
        <TimelineItem title="Next event" />
    </Timeline>
</>);
