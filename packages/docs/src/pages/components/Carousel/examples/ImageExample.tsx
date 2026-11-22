import {Carousel} from '@loreschaeffer/lyco-ui';

export const title = 'Image Carousel';
export const description = <p>A basic implementation holding high-quality images. The carousel automatically creates a sliding track and adds interactive overlay controls.</p>;
export const order = 1;

export const vanillaHtml = `
<div class="carousel" data-lyco-carousel aria-label="Landscape photos" style="--carousel-gap: 0; --carousel-slide-width: 100%;">
  <div class="carousel-track">
    <div class="carousel-slide">
      <img src="https://images.unsplash.com/photo-1682687220742-aba13b6e50ba" alt="Slide 1" style="width: 100%; height: 400px; object-fit: cover; border-radius: var(--radius-lg);" />
    </div>
    <div class="carousel-slide">
      <img src="https://images.unsplash.com/photo-1682687220063-4742bd7fd538" alt="Slide 2" style="width: 100%; height: 400px; object-fit: cover; border-radius: var(--radius-lg);" />
    </div>
    <div class="carousel-slide">
      <img src="https://images.unsplash.com/photo-1682687220199-d0124f48f95b" alt="Slide 3" style="width: 100%; height: 400px; object-fit: cover; border-radius: var(--radius-lg);" />
    </div>
  </div>
</div>
`;

export default function ImageExample() {
    return (
        <Carousel gap="0">
            <img
                src="https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?auto=format&fit=crop&q=80&w=1200"
                alt="Desert landscape"
                style={{width: '100%', height: '400px', objectFit: 'cover', borderRadius: 'var(--radius-lg)'}}
            />
            <img
                src="https://images.unsplash.com/photo-1682687220063-4742bd7fd538?auto=format&fit=crop&q=80&w=1200"
                alt="Mountain view"
                style={{width: '100%', height: '400px', objectFit: 'cover', borderRadius: 'var(--radius-lg)'}}
            />
            <img
                src="https://images.unsplash.com/photo-1682687220199-d0124f48f95b?auto=format&fit=crop&q=80&w=1200"
                alt="Ocean waves"
                style={{width: '100%', height: '400px', objectFit: 'cover', borderRadius: 'var(--radius-lg)'}}
            />
        </Carousel>
    );
}
