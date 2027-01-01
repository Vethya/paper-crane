'use client'

import type { Icon, IconProps, IconWeight } from '@phosphor-icons/react'
import { ArrowClockwise } from '@phosphor-icons/react/dist/csr/ArrowClockwise'
import { ArrowCounterClockwise } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { ArrowDown } from '@phosphor-icons/react/dist/csr/ArrowDown'
import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { ArrowsDownUp } from '@phosphor-icons/react/dist/csr/ArrowsDownUp'
import { ArrowSquareOut } from '@phosphor-icons/react/dist/csr/ArrowSquareOut'
import { ArrowUp } from '@phosphor-icons/react/dist/csr/ArrowUp'
import { Briefcase } from '@phosphor-icons/react/dist/csr/Briefcase'
import { Camera } from '@phosphor-icons/react/dist/csr/Camera'
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown'
import { CaretLeft } from '@phosphor-icons/react/dist/csr/CaretLeft'
import { CaretRight } from '@phosphor-icons/react/dist/csr/CaretRight'
import { CaretUp } from '@phosphor-icons/react/dist/csr/CaretUp'
import { CaretUpDown } from '@phosphor-icons/react/dist/csr/CaretUpDown'
import { ChatCircle } from '@phosphor-icons/react/dist/csr/ChatCircle'
import { Check } from '@phosphor-icons/react/dist/csr/Check'
import { Circle } from '@phosphor-icons/react/dist/csr/Circle'
import { CircleNotch } from '@phosphor-icons/react/dist/csr/CircleNotch'
import { ClipboardText } from '@phosphor-icons/react/dist/csr/ClipboardText'
import { ClockCounterClockwise } from '@phosphor-icons/react/dist/csr/ClockCounterClockwise'
import { CloudCheck } from '@phosphor-icons/react/dist/csr/CloudCheck'
import { Code } from '@phosphor-icons/react/dist/csr/Code'
import { Copy } from '@phosphor-icons/react/dist/csr/Copy'
import { Cursor } from '@phosphor-icons/react/dist/csr/Cursor'
import { DotsSixVertical } from '@phosphor-icons/react/dist/csr/DotsSixVertical'
import { DotsThreeVertical } from '@phosphor-icons/react/dist/csr/DotsThreeVertical'
import { DownloadSimple } from '@phosphor-icons/react/dist/csr/DownloadSimple'
import { FileArrowDown } from '@phosphor-icons/react/dist/csr/FileArrowDown'
import { FileText } from '@phosphor-icons/react/dist/csr/FileText'
import { Folder } from '@phosphor-icons/react/dist/csr/Folder'
import { GraduationCap } from '@phosphor-icons/react/dist/csr/GraduationCap'
import { Info } from '@phosphor-icons/react/dist/csr/Info'
import { Lightning } from '@phosphor-icons/react/dist/csr/Lightning'
import { MagicWand } from '@phosphor-icons/react/dist/csr/MagicWand'
import { MagnifyingGlass } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { MagnifyingGlassMinus } from '@phosphor-icons/react/dist/csr/MagnifyingGlassMinus'
import { MagnifyingGlassPlus } from '@phosphor-icons/react/dist/csr/MagnifyingGlassPlus'
import { Moon } from '@phosphor-icons/react/dist/csr/Moon'
import { NotePencil } from '@phosphor-icons/react/dist/csr/NotePencil'
import { Palette } from '@phosphor-icons/react/dist/csr/Palette'
import { PencilSimple } from '@phosphor-icons/react/dist/csr/PencilSimple'
import { Plug } from '@phosphor-icons/react/dist/csr/Plug'
import { Plus } from '@phosphor-icons/react/dist/csr/Plus'
import { Printer } from '@phosphor-icons/react/dist/csr/Printer'
import { SignOut } from '@phosphor-icons/react/dist/csr/SignOut'
import { Sparkle } from '@phosphor-icons/react/dist/csr/Sparkle'
import { SquaresFour } from '@phosphor-icons/react/dist/csr/SquaresFour'
import { Star } from '@phosphor-icons/react/dist/csr/Star'
import { Sun } from '@phosphor-icons/react/dist/csr/Sun'
import { Tag } from '@phosphor-icons/react/dist/csr/Tag'
import { Trash } from '@phosphor-icons/react/dist/csr/Trash'
import { Trophy } from '@phosphor-icons/react/dist/csr/Trophy'
import { UploadSimple } from '@phosphor-icons/react/dist/csr/UploadSimple'
import { User } from '@phosphor-icons/react/dist/csr/User'
import { WarningCircle } from '@phosphor-icons/react/dist/csr/WarningCircle'
import { X } from '@phosphor-icons/react/dist/csr/X'

// Every icon the app uses, from Phosphor. Each one is imported from its own
// file because the package's index loads all of its icons in development.
function icon(Glyph: Icon, weight: IconWeight = 'regular') {
  return function AppIcon(props: IconProps) {
    // Hidden from screen readers unless the caller names it.
    return (
      <Glyph
        weight={weight}
        aria-hidden={props['aria-label'] ? undefined : true}
        {...props}
      />
    )
  }
}

export type AppIcon = ReturnType<typeof icon>

export const CameraIcon = icon(Camera)
export const ChatIcon = icon(ChatCircle)
export const CloudCheckIcon = icon(CloudCheck)
export const CodeIcon = icon(Code)
export const CopyIcon = icon(Copy)
export const ComponentsIcon = icon(SquaresFour)
export const DownloadIcon = icon(DownloadSimple)
export const EditIcon = icon(PencilSimple)
export const ExternalLinkIcon = icon(ArrowSquareOut)
export const FeedbackIcon = icon(ClipboardText)
export const FileDownloadIcon = icon(FileArrowDown)
export const FileIcon = icon(FileText)
export const HistoryIcon = icon(ClockCounterClockwise)
export const InfoIcon = icon(Info)
export const LogOutIcon = icon(SignOut)
export const MoonIcon = icon(Moon)
export const NewChatIcon = icon(NotePencil)
export const PlugIcon = icon(Plug)
export const PrintIcon = icon(Printer)
export const RedoIcon = icon(ArrowClockwise)
export const ReorderIcon = icon(ArrowsDownUp)
export const SearchIcon = icon(MagnifyingGlass)
export const StarIcon = icon(Star)
export const SunIcon = icon(Sun)
export const TagIcon = icon(Tag)
export const TrashIcon = icon(Trash)
export const UndoIcon = icon(ArrowCounterClockwise)
export const WandIcon = icon(MagicWand)
export const ZoomInIcon = icon(MagnifyingGlassPlus)
export const ZoomOutIcon = icon(MagnifyingGlassMinus)

// The resume's sections.
export const AwardsIcon = icon(Trophy)
export const EducationIcon = icon(GraduationCap)
export const ProfileIcon = icon(User)
export const ProjectsIcon = icon(Folder)
export const SkillsIcon = icon(Lightning)
export const TemplatesIcon = icon(Palette)
export const WorkIcon = icon(Briefcase)

// Simple shapes look too thin next to text, so these are bold or filled.
export const ArrowDownIcon = icon(ArrowDown, 'bold')
export const ArrowRightIcon = icon(ArrowRight, 'bold')
export const ArrowUpIcon = icon(ArrowUp, 'bold')
export const CheckIcon = icon(Check, 'bold')
export const ChevronDownIcon = icon(CaretDown, 'bold')
export const ChevronLeftIcon = icon(CaretLeft, 'bold')
export const ChevronRightIcon = icon(CaretRight, 'bold')
export const ChevronUpIcon = icon(CaretUp, 'bold')
export const CloseIcon = icon(X, 'bold')
export const CursorIcon = icon(Cursor, 'fill')
export const DotIcon = icon(Circle, 'fill')
export const GripIcon = icon(DotsSixVertical, 'bold')
export const MoreIcon = icon(DotsThreeVertical, 'bold')
export const PlusIcon = icon(Plus, 'bold')
export const SortIcon = icon(CaretUpDown, 'bold')
export const SparkleIcon = icon(Sparkle, 'fill')
export const SpinnerIcon = icon(CircleNotch, 'bold')
export const UploadIcon = icon(UploadSimple, 'bold')
export const WarningIcon = icon(WarningCircle, 'bold')
