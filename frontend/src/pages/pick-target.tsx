import { useEffect, useState } from "react"
import {
  FaChevronLeft,
  FaFileArrowDown,
  FaFolderOpen,
  FaFile,
} from "react-icons/fa6"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldDescription,
  FieldLabel,
  FieldGroup,
  FieldContent,
  FieldTitle,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  QuickFind,
  OpenFilePicker,
  CheckFreeSpace,
  SaveSettings,
} from "../../wailsjs/go/main/PickTargetService"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Toaster } from "@/components/ui/sonner"
import { useLocation } from "wouter"

function formatSize(bytes: number): string {
  const gb = bytes / 1024 ** 3
  if (gb >= 1) {
    return `${gb.toFixed(1).replace(".", ",")} ГБ`
  }
  const mb = Math.ceil(bytes / 1024 ** 2)
  return `${mb} МБ`
}

export default function PickTargetPage() {
  const [, navigate] = useLocation()
  const [targetPath, setTargetPath] = useState<string>("")
  const [isDemo, setIsDemo] = useState<boolean>(false)
  const [isBackupChecked, setIsBackupChecked] = useState<boolean>(false)
  const [isDebugChecked, setIsDebugChecked] = useState<boolean>(false)
  const [canBackup, setCanBackup] = useState<boolean>(true)
  const [fileSizeBytes, setFileSizeBytes] = useState<number>(0)
  const [requiredInstallBytes, setRequiredInstallBytes] = useState<number>(0)
  const [requiredBackupBytes, setRequiredBackupBytes] = useState<number>(0)
  const [isSpaceDialogOpen, setIsSpaceDialogOpen] = useState<boolean>(false)
  const [isValid, setIsValid] = useState<boolean>(false)

  async function handleInstallButton() {
    await SaveSettings(targetPath, isDemo, isBackupChecked, isDebugChecked)
    navigate("/install")
  }

  async function handleSuccessfulValidation(
    path: string,
    autoFound: boolean,
    isDemo: boolean
  ) {
    setTargetPath(path)
    setIsDemo(isDemo)

    const space = await CheckFreeSpace(path)
    setFileSizeBytes(space.fileSizeBytes)
    setRequiredInstallBytes(space.requiredInstallBytes)
    setRequiredBackupBytes(space.requiredBackupBytes)
    setCanBackup(space.canBackup)

    if (!space.canBackup) {
      setIsBackupChecked(false)
    }

    if (!space.hasSpace) {
      setIsSpaceDialogOpen(true)
      setIsValid(false)
    } else {
      setIsValid(true)
      if (autoFound) {
        toast.success("Установка найдена", {
          id: "quick-find",
          description: isDemo
            ? "Демо-версия Until Then найдена в Steam."
            : "Until Then найдена в Steam.",
          position: "top-center",
        })
      }
    }
  }

  async function handleManualSelect() {
    try {
      const result = await OpenFilePicker()
      if (result.valid) {
        handleSuccessfulValidation(result.path, false, result.isDemo)
      } else if (result.error !== "not_selected") {
        toast.error("Неверный файл", {
          position: "top-center",
        })
      }
    } catch {
      // TODO: colocar log aqui
    }
  }

  async function handleRetrySpaceCheck() {
    const space = await CheckFreeSpace(targetPath)

    setFileSizeBytes(space.fileSizeBytes)
    setRequiredInstallBytes(space.requiredInstallBytes)
    setRequiredBackupBytes(space.requiredBackupBytes)
    setCanBackup(space.canBackup)

    if (!space.canBackup) {
      setIsBackupChecked(false)
    }

    if (space.hasSpace) {
      setIsSpaceDialogOpen(false)
      setIsValid(true)
    } else {
      toast.error("По-прежнему недостаточно свободного места.", {
        position: "top-center",
      })
    }
  }

  const handleCancelSpaceCheck = () => {
    setIsSpaceDialogOpen(false)
    setTargetPath("")
    setIsValid(false)
    setIsBackupChecked(false)
    setIsDebugChecked(false)
    setFileSizeBytes(0)
    setCanBackup(true)
  }

  useEffect(() => {
    const runQuickFind = async () => {
      try {
        const result = await QuickFind()
        if (result.valid) {
          handleSuccessfulValidation(result.path, true, result.isDemo)
        }
      } catch {
        // TODO: put log here
      }
    }

    runQuickFind()
  }, [])

  return (
    <>
      <Toaster />
      <Button
        variant="ghost"
        size="icon"
        onClick={() => navigate("/")}
        aria-label="Назад"
        className="fixed top-4 left-4 text-muted-foreground hover:cursor-pointer hover:text-foreground"
      >
        <FaChevronLeft />
      </Button>
      <div className="mx-17 flex h-dvh flex-col justify-center select-none">
        <FieldGroup>
          <Field>
            <FieldLabel className="mb-1 text-lg font-semibold">
              Установка игры
            </FieldLabel>
            <FieldDescription>
              Выберите файл UntilThen.pck в папке с игрой.
            </FieldDescription>
            <ButtonGroup>
              <InputGroup>
                <InputGroupAddon
                  align="inline-start"
                  className="pointer-events-none"
                >
                  <FaFile />
                </InputGroupAddon>
                <InputGroupInput
                  disabled
                  value={targetPath}
                  placeholder="Файл не выбран"
                  className="truncate"
                />
              </InputGroup>

              <Button
                className="hover:cursor-pointer"
                variant="outline"
                onClick={handleManualSelect}
              >
                <FaFolderOpen />
                Обзор...
              </Button>
            </ButtonGroup>

            <FieldDescription className="h-5">
              {isValid && (
                <span className="font-medium text-emerald-500">
                  Файл UntilThen.pck успешно проверен!
                  {isDemo ? " Демо-версия." : ""}
                </span>
              )}
            </FieldDescription>
          </Field>

          <div className="flex flex-col gap-3.5">
            <Field orientation="horizontal">
              <Checkbox
                checked={isBackupChecked}
                disabled={!isValid || !canBackup}
                onCheckedChange={(value: boolean) => setIsBackupChecked(value)}
              />
              <FieldContent>
                <FieldTitle className="flex items-center gap-2">
                  <span
                    className={
                      !isValid
                        ? "opacity-50"
                        : !canBackup
                          ? "line-through opacity-50"
                          : undefined
                    }
                  >
                    Создать резервную копию
                  </span>
                  {isValid && !canBackup ? (
                    <span className="text-xs font-normal text-muted-foreground">
                      (Требуется {formatSize(requiredBackupBytes)} свободно)
                    </span>
                  ) : (
                    fileSizeBytes > 0 && (
                      <span
                        className={`text-xs font-normal text-muted-foreground transition-opacity duration-100 ${
                          isBackupChecked ? "opacity-100" : "opacity-0"
                        }`}
                      >
                        (потребуется дополнительно {formatSize(fileSizeBytes)})
                      </span>
                    )
                  )}
                </FieldTitle>
                <FieldDescription className="w-3/5">
                  Сохраняет копию оригинального файла на случай, если вы
                  захотите восстановить стандартный язык.
                </FieldDescription>
              </FieldContent>
            </Field>

            <Field orientation="horizontal">
              <Checkbox
                checked={isDebugChecked}
                disabled={!isValid}
                onCheckedChange={(value: boolean) => setIsDebugChecked(value)}
              />
              <FieldContent>
                <FieldTitle className={!isValid ? "opacity-50" : undefined}>
                  Включить параметры отладки
                </FieldTitle>
                <FieldDescription className="w-3/5">
                  Открывает доступ к инструментам разработчика в игре.
                </FieldDescription>
              </FieldContent>
            </Field>
          </div>
        </FieldGroup>

        <Button
          disabled={!isValid}
          onClick={handleInstallButton}
          size="lg"
          className="mt-7 w-full hover:cursor-pointer"
        >
          <FaFileArrowDown />
          Начать установку
        </Button>

        <AlertDialog
          open={isSpaceDialogOpen}
          onOpenChange={(open) => {
            if (!open) handleCancelSpaceCheck()
          }}
        >
          <AlertDialogContent onOverlayClick={handleCancelSpaceCheck}>
            <AlertDialogHeader>
              <AlertDialogTitle>Недостаточно места на диске</AlertDialogTitle>
              <AlertDialogDescription>
                На диске, где установлена игра, нет необходимых{" "}
                <strong>{formatSize(requiredInstallBytes)}</strong> свободного
                места. Освободите место и повторите попытку.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <Button variant="outline" onClick={handleCancelSpaceCheck}>
                Отмена
              </Button>
              <Button onClick={handleRetrySpaceCheck}>
                Повторить попытку
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </>
  )
}
