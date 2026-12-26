'use client'

import type { Icon, IconProps, IconWeight } from '@phosphor-icons/react'
import { ArrowClockwise } from '@phosphor-icons/react/dist/csr/ArrowClockwise'
import { ArrowCounterClockwise } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { ArrowDown } from '@phosphor-icons/react/dist/csr/ArrowDown'
import { ArrowsDownUp } from '@phosphor-icons/react/dist/csr/ArrowsDownUp'
import { ArrowSquareOut } from '@phosphor-icons/react/dist/csr/ArrowSquareOut'
import { ArrowUp } from '@phosphor-icons/react/dist/csr/ArrowUp'
import { Camera } from '@phosphor-icons/react/dist/csr/Camera'
import { CaretDown } from '@phosphor-icons/react/dist/csr/CaretDown'
import { CaretLeft } from '@phosphor-icons/react/dist/csr/CaretLeft'
import { CaretRight } from '@phosphor-icons/react/dist/csr/CaretRight'
import { CaretUp } from '@phosphor-icons/react/dist/csr/CaretUp'
import { Check } from '@phosphor-icons/react/dist/csr/Check'
import { Circle } from '@phosphor-icons/react/dist/csr/Circle'
import { CircleNotch } from '@phosphor-icons/react/dist/csr/CircleNotch'
import { DotsSixVertical } from '@phosphor-icons/react/dist/csr/DotsSixVertical'
import { DotsThreeVertical } from '@phosphor-icons/react/dist/csr/DotsThreeVertical'
import { DownloadSimple } from '@phosphor-icons/react/dist/csr/DownloadSimple'
import { FileText } from '@phosphor-icons/react/dist/csr/FileText'
import { MagnifyingGlass } from '@phosphor-icons/react/dist/csr/MagnifyingGlass'
import { Moon } from '@phosphor-icons/react/dist/csr/Moon'
import { PencilSimple } from '@phosphor-icons/react/dist/csr/PencilSimple'
import { Plug } from '@phosphor-icons/react/dist/csr/Plug'
import { Plus } from '@phosphor-icons/react/dist/csr/Plus'
import { SignOut } from '@phosphor-icons/react/dist/csr/SignOut'
import { Sparkle } from '@phosphor-icons/react/dist/csr/Sparkle'
import { SquaresFour } from '@phosphor-icons/react/dist/csr/SquaresFour'
import { Sun } from '@phosphor-icons/react/dist/csr/Sun'
import { Tag } from '@phosphor-icons/react/dist/csr/Tag'
import { Trash } from '@phosphor-icons/react/dist/csr/Trash'
import { UploadSimple } from '@phosphor-icons/react/dist/csr/UploadSimple'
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
export const ComponentsIcon = icon(SquaresFour)
export const DownloadIcon = icon(DownloadSimple)
export const EditIcon = icon(PencilSimple)
export const ExternalLinkIcon = icon(ArrowSquareOut)
export const FileIcon = icon(FileText)
export const LogOutIcon = icon(SignOut)
export const MoonIcon = icon(Moon)
export const PlugIcon = icon(Plug)
export const RedoIcon = icon(ArrowClockwise)
export const ReorderIcon = icon(ArrowsDownUp)
export const SearchIcon = icon(MagnifyingGlass)
export const SunIcon = icon(Sun)
export const TagIcon = icon(Tag)
export const TrashIcon = icon(Trash)
export const UndoIcon = icon(ArrowCounterClockwise)

// Simple shapes look too thin next to text, so these are bold or filled.
export const ArrowDownIcon = icon(ArrowDown, 'bold')
export const ArrowUpIcon = icon(ArrowUp, 'bold')
export const CheckIcon = icon(Check, 'bold')
export const ChevronDownIcon = icon(CaretDown, 'bold')
export const ChevronLeftIcon = icon(CaretLeft, 'bold')
export const ChevronRightIcon = icon(CaretRight, 'bold')
export const ChevronUpIcon = icon(CaretUp, 'bold')
export const CloseIcon = icon(X, 'bold')
export const DotIcon = icon(Circle, 'fill')
export const GripIcon = icon(DotsSixVertical, 'bold')
export const MoreIcon = icon(DotsThreeVertical, 'bold')
export const PlusIcon = icon(Plus, 'bold')
export const SparkleIcon = icon(Sparkle, 'fill')
export const SpinnerIcon = icon(CircleNotch, 'bold')
export const UploadIcon = icon(UploadSimple, 'bold')
