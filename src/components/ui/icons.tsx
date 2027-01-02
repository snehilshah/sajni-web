// Every icon in the app: Microsoft's Fluent System Icons, from their package of
// plain SVG files (no code, so nothing of theirs runs here). Import icons from
// this file only. To add one: import its `_24_regular` file (and `_24_filled`
// when it shows something chosen) and export it below.
import type { ReactNode, Ref, SVGProps } from 'react';

import activityR from '@fluentui/svg-icons/icons/pulse_24_regular.svg?raw';
import alarmClockR from '@fluentui/svg-icons/icons/clock_alarm_24_regular.svg?raw';
import alertCircleR from '@fluentui/svg-icons/icons/error_circle_24_regular.svg?raw';
import alertTriangleR from '@fluentui/svg-icons/icons/warning_24_regular.svg?raw';
import alignLeftR from '@fluentui/svg-icons/icons/text_align_left_24_regular.svg?raw';
import archiveR from '@fluentui/svg-icons/icons/archive_24_regular.svg?raw';
import archiveRestoreR from '@fluentui/svg-icons/icons/archive_arrow_back_24_regular.svg?raw';
import arrowDownR from '@fluentui/svg-icons/icons/arrow_down_24_regular.svg?raw';
import arrowDownLeftR from '@fluentui/svg-icons/icons/arrow_down_left_24_regular.svg?raw';
import arrowDownToLineR from '@fluentui/svg-icons/icons/arrow_download_24_regular.svg?raw';
import arrowLeftR from '@fluentui/svg-icons/icons/arrow_left_24_regular.svg?raw';
import arrowLeftRightR from '@fluentui/svg-icons/icons/arrow_swap_24_regular.svg?raw';
import arrowRightR from '@fluentui/svg-icons/icons/arrow_right_24_regular.svg?raw';
import arrowUpR from '@fluentui/svg-icons/icons/arrow_up_24_regular.svg?raw';
import arrowUpRightR from '@fluentui/svg-icons/icons/arrow_up_right_24_regular.svg?raw';
import banR from '@fluentui/svg-icons/icons/prohibited_24_regular.svg?raw';
import bellR from '@fluentui/svg-icons/icons/alert_24_regular.svg?raw';
import bellF from '@fluentui/svg-icons/icons/alert_24_filled.svg?raw';
import boldR from '@fluentui/svg-icons/icons/text_bold_24_regular.svg?raw';
import bookOpenR from '@fluentui/svg-icons/icons/book_open_24_regular.svg?raw';
import bookOpenF from '@fluentui/svg-icons/icons/book_open_24_filled.svg?raw';
import bookmarkR from '@fluentui/svg-icons/icons/bookmark_24_regular.svg?raw';
import bookmarkPlusR from '@fluentui/svg-icons/icons/bookmark_add_24_regular.svg?raw';
import briefcaseR from '@fluentui/svg-icons/icons/briefcase_24_regular.svg?raw';
import calendarR from '@fluentui/svg-icons/icons/calendar_ltr_24_regular.svg?raw';
import calendarClockR from '@fluentui/svg-icons/icons/calendar_clock_24_regular.svg?raw';
import calendarDaysR from '@fluentui/svg-icons/icons/calendar_month_24_regular.svg?raw';
import calendarRangeR from '@fluentui/svg-icons/icons/calendar_work_week_24_regular.svg?raw';
import calendarX2R from '@fluentui/svg-icons/icons/calendar_cancel_24_regular.svg?raw';
import cameraR from '@fluentui/svg-icons/icons/camera_24_regular.svg?raw';
import carR from '@fluentui/svg-icons/icons/vehicle_car_24_regular.svg?raw';
import castR from '@fluentui/svg-icons/icons/cast_24_regular.svg?raw';
import castF from '@fluentui/svg-icons/icons/cast_24_filled.svg?raw';
import chartColumnR from '@fluentui/svg-icons/icons/data_bar_vertical_24_regular.svg?raw';
import chartColumnF from '@fluentui/svg-icons/icons/data_bar_vertical_24_filled.svg?raw';
import checkR from '@fluentui/svg-icons/icons/checkmark_24_regular.svg?raw';
import checkF from '@fluentui/svg-icons/icons/checkmark_24_filled.svg?raw';
import checkSquareR from '@fluentui/svg-icons/icons/checkmark_square_24_regular.svg?raw';
import checkSquareF from '@fluentui/svg-icons/icons/checkmark_square_24_filled.svg?raw';
import chevronDownR from '@fluentui/svg-icons/icons/chevron_down_24_regular.svg?raw';
import chevronLeftR from '@fluentui/svg-icons/icons/chevron_left_24_regular.svg?raw';
import chevronRightR from '@fluentui/svg-icons/icons/chevron_right_24_regular.svg?raw';
import chevronUpIconR from '@fluentui/svg-icons/icons/chevron_up_24_regular.svg?raw';
import circleR from '@fluentui/svg-icons/icons/circle_24_regular.svg?raw';
import circleCheckR from '@fluentui/svg-icons/icons/checkmark_circle_24_regular.svg?raw';
import circleHelpR from '@fluentui/svg-icons/icons/question_circle_24_regular.svg?raw';
import clockR from '@fluentui/svg-icons/icons/clock_24_regular.svg?raw';
import codeR from '@fluentui/svg-icons/icons/code_24_regular.svg?raw';
import coinsR from '@fluentui/svg-icons/icons/coin_stack_24_regular.svg?raw';
import copyR from '@fluentui/svg-icons/icons/copy_24_regular.svg?raw';
import cornerDownLeftR from '@fluentui/svg-icons/icons/arrow_enter_left_24_regular.svg?raw';
import cornerDownRightR from '@fluentui/svg-icons/icons/arrow_turn_down_right_20_regular.svg?raw';
import creditCardR from '@fluentui/svg-icons/icons/payment_24_regular.svg?raw';
import crownR from '@fluentui/svg-icons/icons/crown_24_regular.svg?raw';
import crownF from '@fluentui/svg-icons/icons/crown_24_filled.svg?raw';
import downloadR from '@fluentui/svg-icons/icons/arrow_download_24_regular.svg?raw';
import emphasisR from '@fluentui/svg-icons/icons/star_emphasis_24_regular.svg?raw';
import emphasisF from '@fluentui/svg-icons/icons/star_emphasis_24_filled.svg?raw';
import externalLinkR from '@fluentui/svg-icons/icons/open_24_regular.svg?raw';
import eyeR from '@fluentui/svg-icons/icons/eye_24_regular.svg?raw';
import filePlusR from '@fluentui/svg-icons/icons/document_add_24_regular.svg?raw';
import fileTextR from '@fluentui/svg-icons/icons/document_text_24_regular.svg?raw';
import filmR from '@fluentui/svg-icons/icons/filmstrip_24_regular.svg?raw';
import filmF from '@fluentui/svg-icons/icons/filmstrip_24_filled.svg?raw';
import filterR from '@fluentui/svg-icons/icons/filter_24_regular.svg?raw';
import flameR from '@fluentui/svg-icons/icons/fire_24_regular.svg?raw';
import flameF from '@fluentui/svg-icons/icons/fire_24_filled.svg?raw';
import folderR from '@fluentui/svg-icons/icons/folder_24_regular.svg?raw';
import folderInputR from '@fluentui/svg-icons/icons/folder_arrow_right_24_regular.svg?raw';
import folderPlusR from '@fluentui/svg-icons/icons/folder_add_24_regular.svg?raw';
import giftR from '@fluentui/svg-icons/icons/gift_24_regular.svg?raw';
import gitBranchR from '@fluentui/svg-icons/icons/branch_24_regular.svg?raw';
import globeR from '@fluentui/svg-icons/icons/globe_24_regular.svg?raw';
import hashR from '@fluentui/svg-icons/icons/number_symbol_24_regular.svg?raw';
import heading2R from '@fluentui/svg-icons/icons/text_header_2_24_regular.svg?raw';
import heartR from '@fluentui/svg-icons/icons/heart_24_regular.svg?raw';
import historyR from '@fluentui/svg-icons/icons/history_24_regular.svg?raw';
import homeR from '@fluentui/svg-icons/icons/home_24_regular.svg?raw';
import homeF from '@fluentui/svg-icons/icons/home_24_filled.svg?raw';
import hourglassR from '@fluentui/svg-icons/icons/hourglass_24_regular.svg?raw';
import imageR from '@fluentui/svg-icons/icons/image_24_regular.svg?raw';
import imageF from '@fluentui/svg-icons/icons/image_24_filled.svg?raw';
import inboxR from '@fluentui/svg-icons/icons/mail_inbox_24_regular.svg?raw';
import infoIconR from '@fluentui/svg-icons/icons/info_24_regular.svg?raw';
import italicR from '@fluentui/svg-icons/icons/text_italic_24_regular.svg?raw';
import landmarkR from '@fluentui/svg-icons/icons/building_bank_24_regular.svg?raw';
import lightbulbR from '@fluentui/svg-icons/icons/lightbulb_24_regular.svg?raw';
import lightbulbF from '@fluentui/svg-icons/icons/lightbulb_24_filled.svg?raw';
import link2R from '@fluentui/svg-icons/icons/link_24_regular.svg?raw';
import listR from '@fluentui/svg-icons/icons/text_bullet_list_24_regular.svg?raw';
import listChecksR from '@fluentui/svg-icons/icons/task_list_ltr_24_regular.svg?raw';
import logOutR from '@fluentui/svg-icons/icons/sign_out_24_regular.svg?raw';
import mailR from '@fluentui/svg-icons/icons/mail_24_regular.svg?raw';
import mapPinR from '@fluentui/svg-icons/icons/location_24_regular.svg?raw';
import maximize2R from '@fluentui/svg-icons/icons/arrow_maximize_24_regular.svg?raw';
import messageSquareR from '@fluentui/svg-icons/icons/chat_24_regular.svg?raw';
import minusR from '@fluentui/svg-icons/icons/subtract_24_regular.svg?raw';
import monitorR from '@fluentui/svg-icons/icons/desktop_24_regular.svg?raw';
import monitorF from '@fluentui/svg-icons/icons/desktop_24_filled.svg?raw';
import monitorPlayR from '@fluentui/svg-icons/icons/video_clip_24_regular.svg?raw';
import moonR from '@fluentui/svg-icons/icons/weather_moon_24_regular.svg?raw';
import moreHorizontalR from '@fluentui/svg-icons/icons/more_horizontal_24_regular.svg?raw';
import moreVerticalR from '@fluentui/svg-icons/icons/more_vertical_24_regular.svg?raw';
import moveHorizontalR from '@fluentui/svg-icons/icons/arrow_bidirectional_left_right_24_regular.svg?raw';
import moviesR from '@fluentui/svg-icons/icons/movies_and_tv_24_regular.svg?raw';
import moviesF from '@fluentui/svg-icons/icons/movies_and_tv_24_filled.svg?raw';
import notebookR from '@fluentui/svg-icons/icons/notebook_24_regular.svg?raw';
import notebookF from '@fluentui/svg-icons/icons/notebook_24_filled.svg?raw';
import notebookPenR from '@fluentui/svg-icons/icons/note_edit_24_regular.svg?raw';
import octagonXIconR from '@fluentui/svg-icons/icons/dismiss_circle_24_regular.svg?raw';
import panelLeftR from '@fluentui/svg-icons/icons/panel_left_24_regular.svg?raw';
import panelLeftCloseR from '@fluentui/svg-icons/icons/panel_left_contract_24_regular.svg?raw';
import panelRightR from '@fluentui/svg-icons/icons/panel_right_24_regular.svg?raw';
import panelRightCloseR from '@fluentui/svg-icons/icons/panel_right_contract_24_regular.svg?raw';
import pencilR from '@fluentui/svg-icons/icons/edit_24_regular.svg?raw';
import piggyBankR from '@fluentui/svg-icons/icons/savings_24_regular.svg?raw';
import pinR from '@fluentui/svg-icons/icons/pin_24_regular.svg?raw';
import pinOffR from '@fluentui/svg-icons/icons/pin_off_24_regular.svg?raw';
import playR from '@fluentui/svg-icons/icons/play_24_regular.svg?raw';
import playF from '@fluentui/svg-icons/icons/play_24_filled.svg?raw';
import plusR from '@fluentui/svg-icons/icons/add_24_regular.svg?raw';
import plusF from '@fluentui/svg-icons/icons/add_24_filled.svg?raw';
import quoteR from '@fluentui/svg-icons/icons/text_quote_24_regular.svg?raw';
import receiptR from '@fluentui/svg-icons/icons/receipt_24_regular.svg?raw';
import refreshCwR from '@fluentui/svg-icons/icons/arrow_clockwise_24_regular.svg?raw';
import repeatR from '@fluentui/svg-icons/icons/arrow_repeat_all_24_regular.svg?raw';
import rotateCcwR from '@fluentui/svg-icons/icons/arrow_undo_24_regular.svg?raw';
import saveR from '@fluentui/svg-icons/icons/save_24_regular.svg?raw';
import scissorsR from '@fluentui/svg-icons/icons/cut_24_regular.svg?raw';
import searchR from '@fluentui/svg-icons/icons/search_24_regular.svg?raw';
import settingsR from '@fluentui/svg-icons/icons/settings_24_regular.svg?raw';
import skipForwardR from '@fluentui/svg-icons/icons/fast_forward_24_regular.svg?raw';
import slidersHorizontalR from '@fluentui/svg-icons/icons/options_24_regular.svg?raw';
import sparklesR from '@fluentui/svg-icons/icons/sparkle_24_regular.svg?raw';
import sparklesF from '@fluentui/svg-icons/icons/sparkle_24_filled.svg?raw';
import starR from '@fluentui/svg-icons/icons/star_24_regular.svg?raw';
import starF from '@fluentui/svg-icons/icons/star_24_filled.svg?raw';
import stickyNoteR from '@fluentui/svg-icons/icons/note_24_regular.svg?raw';
import stickyNoteF from '@fluentui/svg-icons/icons/note_24_filled.svg?raw';
import sunR from '@fluentui/svg-icons/icons/weather_sunny_24_regular.svg?raw';
import tagsR from '@fluentui/svg-icons/icons/tag_multiple_24_regular.svg?raw';
import targetR from '@fluentui/svg-icons/icons/target_24_regular.svg?raw';
import trash2R from '@fluentui/svg-icons/icons/delete_24_regular.svg?raw';
import trendingDownR from '@fluentui/svg-icons/icons/arrow_trending_down_24_regular.svg?raw';
import trendingUpR from '@fluentui/svg-icons/icons/arrow_trending_24_regular.svg?raw';
import tvR from '@fluentui/svg-icons/icons/tv_24_regular.svg?raw';
import tvF from '@fluentui/svg-icons/icons/tv_24_filled.svg?raw';
import typeR from '@fluentui/svg-icons/icons/text_t_24_regular.svg?raw';
import uploadR from '@fluentui/svg-icons/icons/arrow_upload_24_regular.svg?raw';
import venetianMaskR from '@fluentui/svg-icons/icons/glasses_24_regular.svg?raw';
import videoR from '@fluentui/svg-icons/icons/video_24_regular.svg?raw';
import videoF from '@fluentui/svg-icons/icons/video_24_filled.svg?raw';
import walletR from '@fluentui/svg-icons/icons/wallet_24_regular.svg?raw';
import wand2R from '@fluentui/svg-icons/icons/wand_24_regular.svg?raw';
import xR from '@fluentui/svg-icons/icons/dismiss_24_regular.svg?raw';
import zapR from '@fluentui/svg-icons/icons/flash_24_regular.svg?raw';

export interface IconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
  /** The solid drawing, for what is chosen or done; also the bolder tick and plus. */
  filled?: boolean;
  ref?: Ref<SVGSVGElement>;
}
export type IconType = (props: IconProps) => ReactNode;

function icon(regular: string, solid = regular): IconType {
  const read = (file: string) => ({
    viewBox: /viewBox="([^"]+)"/.exec(file)?.[1],
    html: file.replace(/^<svg[^>]*>|<\/svg>\s*$/g, ''),
  });
  const drawings = [read(regular), read(solid)];
  // `children` are dropped: Base UI hands some to the icons it renders.
  return function Icon({ size = 24, filled = false, children: _children, ...props }) {
    const { viewBox, html } = drawings[filled ? 1 : 0];
    return (
      <svg
        aria-hidden={props['aria-label'] ? undefined : true}
        width={size}
        height={size}
        viewBox={viewBox}
        fill="currentColor"
        {...props}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  };
}

export const Activity = icon(activityR);
export const AlarmClock = icon(alarmClockR);
export const AlertCircle = icon(alertCircleR);
export const AlertTriangle = icon(alertTriangleR);
export const AlignLeft = icon(alignLeftR);
export const Archive = icon(archiveR);
export const ArchiveRestore = icon(archiveRestoreR);
export const ArrowDown = icon(arrowDownR);
export const ArrowDownLeft = icon(arrowDownLeftR);
export const ArrowDownToLine = icon(arrowDownToLineR);
export const ArrowLeft = icon(arrowLeftR);
export const ArrowLeftRight = icon(arrowLeftRightR);
export const ArrowRight = icon(arrowRightR);
export const ArrowUp = icon(arrowUpR);
export const ArrowUpRight = icon(arrowUpRightR);
export const Ban = icon(banR);
export const Bell = icon(bellR, bellF);
export const Bold = icon(boldR);
export const BookOpen = icon(bookOpenR, bookOpenF);
export const Bookmark = icon(bookmarkR);
export const BookmarkPlus = icon(bookmarkPlusR);
export const Briefcase = icon(briefcaseR);
export const Calendar = icon(calendarR);
export const CalendarClock = icon(calendarClockR);
export const CalendarDays = icon(calendarDaysR);
export const CalendarRange = icon(calendarRangeR);
export const CalendarX2 = icon(calendarX2R);
export const Camera = icon(cameraR);
export const Car = icon(carR);
export const Cast = icon(castR, castF);
export const ChartColumn = icon(chartColumnR, chartColumnF);
export const Check = icon(checkR, checkF);
export const CheckSquare = icon(checkSquareR, checkSquareF);
export const ChevronDown = icon(chevronDownR);
export const ChevronLeft = icon(chevronLeftR);
export const ChevronRight = icon(chevronRightR);
export const ChevronUpIcon = icon(chevronUpIconR);
export const Circle = icon(circleR);
export const CircleCheck = icon(circleCheckR);
export const CircleHelp = icon(circleHelpR);
export const Clock = icon(clockR);
export const Code = icon(codeR);
export const Coins = icon(coinsR);
export const Copy = icon(copyR);
export const CornerDownLeft = icon(cornerDownLeftR);
export const CornerDownRight = icon(cornerDownRightR);
export const CreditCard = icon(creditCardR);
export const Crown = icon(crownR, crownF);
export const Download = icon(downloadR);
export const Emphasis = icon(emphasisR, emphasisF);
export const ExternalLink = icon(externalLinkR);
export const Eye = icon(eyeR);
export const FilePlus = icon(filePlusR);
export const FileText = icon(fileTextR);
export const Film = icon(filmR, filmF);
export const Filter = icon(filterR);
export const Flame = icon(flameR, flameF);
export const Folder = icon(folderR);
export const FolderInput = icon(folderInputR);
export const FolderPlus = icon(folderPlusR);
export const Gift = icon(giftR);
export const GitBranch = icon(gitBranchR);
export const Globe = icon(globeR);
export const Hash = icon(hashR);
export const Heading2 = icon(heading2R);
export const Heart = icon(heartR);
export const History = icon(historyR);
export const Home = icon(homeR, homeF);
export const Hourglass = icon(hourglassR);
export const Image = icon(imageR, imageF);
export const Inbox = icon(inboxR);
export const InfoIcon = icon(infoIconR);
export const Italic = icon(italicR);
export const Landmark = icon(landmarkR);
export const Lightbulb = icon(lightbulbR, lightbulbF);
export const Link2 = icon(link2R);
export const List = icon(listR);
export const ListChecks = icon(listChecksR);
export const LogOut = icon(logOutR);
export const Mail = icon(mailR);
export const MapPin = icon(mapPinR);
export const Maximize2 = icon(maximize2R);
export const MessageSquare = icon(messageSquareR);
export const Minus = icon(minusR);
export const Monitor = icon(monitorR, monitorF);
export const MonitorPlay = icon(monitorPlayR);
export const Moon = icon(moonR);
export const MoreHorizontal = icon(moreHorizontalR);
export const MoreVertical = icon(moreVerticalR);
export const MoveHorizontal = icon(moveHorizontalR);
export const Movies = icon(moviesR, moviesF);
export const Notebook = icon(notebookR, notebookF);
export const NotebookPen = icon(notebookPenR);
export const OctagonXIcon = icon(octagonXIconR);
export const PanelLeft = icon(panelLeftR);
export const PanelLeftClose = icon(panelLeftCloseR);
export const PanelRight = icon(panelRightR);
export const PanelRightClose = icon(panelRightCloseR);
export const Pencil = icon(pencilR);
export const PiggyBank = icon(piggyBankR);
export const Pin = icon(pinR);
export const PinOff = icon(pinOffR);
export const Play = icon(playR, playF);
export const Plus = icon(plusR, plusF);
export const Quote = icon(quoteR);
export const Receipt = icon(receiptR);
export const RefreshCw = icon(refreshCwR);
export const Repeat = icon(repeatR);
export const RotateCcw = icon(rotateCcwR);
export const Save = icon(saveR);
export const Scissors = icon(scissorsR);
export const Search = icon(searchR);
export const Settings = icon(settingsR);
export const SkipForward = icon(skipForwardR);
export const SlidersHorizontal = icon(slidersHorizontalR);
export const Sparkles = icon(sparklesR, sparklesF);
export const Star = icon(starR, starF);
export const StickyNote = icon(stickyNoteR, stickyNoteF);
export const Sun = icon(sunR);
export const Tags = icon(tagsR);
export const Target = icon(targetR);
export const Trash2 = icon(trash2R);
export const TrendingDown = icon(trendingDownR);
export const TrendingUp = icon(trendingUpR);
export const Tv = icon(tvR, tvF);
export const Type = icon(typeR);
export const Upload = icon(uploadR);
export const VenetianMask = icon(venetianMaskR);
export const Video = icon(videoR, videoF);
export const Wallet = icon(walletR);
export const Wand2 = icon(wand2R);
export const X = icon(xR);
export const Zap = icon(zapR);

/** Waiting; used with `animate-spin`. */
export const Loader2: IconType = ({ size = 24, filled: _filled, children: _children, ...props }) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" {...props}>
    <path d="M12 3a9 9 0 1 1-9 9" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

// The same icons under the names where a plain one would clash.
export {
  Calendar as CalendarIcon,
  CircleCheck as CheckCircle2,
  Check as CheckIcon,
  ChevronDown as ChevronDownIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  CircleCheck as CircleCheckIcon,
  Pencil as Edit3,
  Image as ImageIcon,
  Loader2 as Loader2Icon,
  Minus as MinusIcon,
  Search as SearchIcon,
  AlertTriangle as TriangleAlertIcon,
  X as XIcon,
};
