import {Timeline, TimelineItem} from '@loreschaeffer/lyco-ui';

export const title = 'End-aligned timeline';
export const description = 'Place the vertical timeline on the reading direction’s end side.';
export const order = 4;

export const vanillaHtml = `
<ol class="timeline timeline-vertical timeline-end">
  <li class="timeline-item">
    <span class="timeline-icon-wrapper" aria-hidden="true"><span class="timeline-icon"></span></span>
    <div class="timeline-content"><div class="timeline-title">Draft ready</div></div>
  </li>
  <li class="timeline-item">
    <span class="timeline-icon-wrapper" aria-hidden="true"><span class="timeline-icon"></span></span>
    <div class="timeline-content"><div class="timeline-title">Review complete</div></div>
  </li>
</ol>
`;

export default function EndAlignedExample() {
    return (
        <Timeline align="end">
            <TimelineItem title="Draft ready" />
            <TimelineItem title="Review complete" />
        </Timeline>
    );
}
