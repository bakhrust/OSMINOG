import { TOOL_UI_IMAGES, type UiEntry } from './toolUiImages';
import { TOOL_UI_PDF } from './toolUiPdf';
import { TOOL_UI_OFFICE } from './toolUiOffice';
import { TOOL_UI_DEV } from './toolUiDev';
import { TOOL_UI_DESIGN } from './toolUiDesign';
import { TOOL_UI_EXTRA } from './toolUiExtra';
import { TOOL_UI_RECENT } from './toolUiRecent';
import { TOOL_UI_JELLY } from './toolUiJelly';
import { TOOL_UI_NEW_TOOLS } from './toolUiNewTools';

export const TOOL_UI_DICT: Record<string, UiEntry> = {
  ...TOOL_UI_IMAGES,
  ...TOOL_UI_PDF,
  ...TOOL_UI_OFFICE,
  ...TOOL_UI_DEV,
  ...TOOL_UI_DESIGN,
  ...TOOL_UI_EXTRA,
  ...TOOL_UI_RECENT,
  ...TOOL_UI_JELLY,
  ...TOOL_UI_NEW_TOOLS,
};



