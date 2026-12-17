import {initLycoAccordions} from '../components/Accordion/Accordion.vanilla';
import {initLycoAlerts} from '../components/Alert/Alert.vanilla';
import {initLycoCodes} from '../components/Code/Code.vanilla';
import {initLycoColorPickers} from '../components/ColorPicker/ColorPicker.vanilla';
import {initLycoCheckboxes} from '../components/Checkbox/Checkbox.vanilla';
import {initLycoContextMenus} from '../components/ContextMenu/ContextMenu.vanilla';
import {initLycoDropdownMenus} from '../components/DropdownMenu/DropdownMenu.vanilla';
import {initLycoFileUploads} from '../components/FileUpload/FileUpload.vanilla';
import {initLycoImageViewers} from '../components/ImageViewer/ImageViewer.vanilla';
import {initLycoInputs} from '../components/Input/Input.vanilla';
import {initLycoModals} from '../components/Modal/Modal.vanilla';
import {initLycoNavbars} from '../components/Navbar/Navbar.vanilla';
import {initLycoPagination} from '../components/Pagination/Pagination.vanilla';
import {initLycoRanges} from '../components/Range/Range.vanilla';
import {initLycoSelects} from '../components/Select/Select.vanilla';
import {initLycoSidebars} from '../components/Sidebar/Sidebar.vanilla';
import {initTabs} from '../components/Tabs/Tabs.vanilla';
import {initTooltips} from '../components/Tooltip/Tooltip.vanilla';
import {initLycoTextareas} from '../components/Textarea/Textarea.vanilla';
import {initLycoDatePickers} from '../components/DatePicker/DatePicker.vanilla';
import {initLycoTimePickers} from '../components/DatePicker/TimePicker.vanilla';
import {initLycoDateTimePickers} from '../components/DatePicker/DateTimePicker.vanilla';
import {initLycoDataTables} from '../components/DataTable/DataTable.vanilla';
import {initLycoCarousels} from '../components/Carousel/Carousel.vanilla';
import {initLycoTreeViews} from '../components/TreeView/TreeView.vanilla';
import {initLycoAvatars} from '../components/Avatar/Avatar.vanilla';
import {initLycoProgressBars} from '../components/ProgressBar/ProgressBar.vanilla';
import {initLycoSteppers} from '../components/Stepper/Stepper.vanilla';
import {controllerRegistry} from './controller-registry';

export function initLycoUI(root: ParentNode = document): void {
  initLycoSelects(root);
  initLycoRanges(root);
  initLycoInputs(root);
  initLycoAccordions(root);
  initLycoAlerts(root);
  initLycoCodes(root);
  initLycoModals(root);
  initLycoNavbars(root);
  initLycoSidebars(root);
  initLycoContextMenus(root);
  initLycoDropdownMenus(root);
  initLycoPagination(root);
  initTabs(root);
  initTooltips(root);
  initLycoTextareas(root);
  initLycoDatePickers(root);
  initLycoTimePickers(root);
  initLycoDateTimePickers(root);
  initLycoColorPickers(root);
  initLycoCheckboxes(root);
  initLycoDataTables(root);
  initLycoCarousels(root);
  initLycoTreeViews(root);
  initLycoFileUploads(root);
  initLycoImageViewers(root);
  initLycoAvatars(root);
  initLycoProgressBars(root);
  initLycoSteppers(root);
}

export function destroyLycoUI(root: ParentNode = document): void {
  controllerRegistry.destroy(root);
}
