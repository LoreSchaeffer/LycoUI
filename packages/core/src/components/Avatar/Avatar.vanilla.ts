import {BaseController} from '../../vanilla/BaseController';
import {controllerRegistry} from '../../vanilla/controller-registry';
import {elementsInRoot, preserveDomAttributes} from '../../vanilla/scoped-dom';

export function initLycoAvatars(root: ParentNode = document): void {
    for (const avatar of elementsInRoot(root, '.avatar[data-lyco-avatar]')) {
        if (controllerRegistry.get(avatar, 'avatar')) continue;
        const image = avatar.querySelector<HTMLImageElement>(':scope > img.avatar-image');
        const fallback = avatar.querySelector<HTMLElement>(':scope > .avatar-fallback');
        if (!image || !fallback) continue;

        const controller = new BaseController();
        const authoredRole = fallback.getAttribute('role');
        const authoredLabel = fallback.getAttribute('aria-label');
        const update = (failed: boolean) => {
            const hasSource = Boolean(image.getAttribute('src') || image.getAttribute('srcset'));
            const showFallback = !hasSource || failed;
            image.hidden = showFallback;
            fallback.hidden = !showFallback;
            const label = authoredLabel ?? image.alt;
            const role = authoredRole ?? (label ? 'img' : '');
            if (label) fallback.setAttribute('aria-label', label);
            else fallback.removeAttribute('aria-label');
            if (role) fallback.setAttribute('role', role);
            else fallback.removeAttribute('role');
        };
        const updateFromImage = () => update(image.complete && image.naturalWidth === 0);
        controller.addCleanup(preserveDomAttributes(image, ['hidden']));
        controller.addCleanup(preserveDomAttributes(fallback, ['hidden', 'role', 'aria-label']));
        controller.listen(image, 'error', () => update(true));
        controller.listen(image, 'load', () => update(false));
        const Observer = avatar.ownerDocument.defaultView?.MutationObserver;
        const observer = Observer && new Observer(updateFromImage);
        observer?.observe(image, {attributes: true, attributeFilter: ['src', 'srcset', 'sizes', 'alt']});
        controller.addCleanup(() => observer?.disconnect());
        updateFromImage();
        controllerRegistry.register(avatar, 'avatar', controller);
    }
}
