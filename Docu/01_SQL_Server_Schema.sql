/* ============================================================================
   JARVIS OS — ESQUEMA BASE DE DATOS PARA SQL SERVER (T-SQL)
   Compatible con GeneXus (Transactions / Data Views) y VPS SQL Server
   Convención: IDs NVARCHAR(64) para aceptar UUIDs o IDs generados offline en PWA
   ============================================================================ */

-- CREATE DATABASE JarvisOS;
-- GO
-- USE JarvisOS;
-- GO

/* ----------------------------------------------------------------------------
   0. USUARIO / CONFIGURACIÓN GLOBAL (Soporta 1 usuario personal o multi-cuenta)
   ---------------------------------------------------------------------------- */
CREATE TABLE JarvisUser (
    UserId              NVARCHAR(64)   NOT NULL PRIMARY KEY,
    Username            NVARCHAR(80)   NOT NULL UNIQUE,
    PinHash             NVARCHAR(256)  NOT NULL,
    TelegramChatId      NVARCHAR(64)   NULL,
    Manifesto           NVARCHAR(MAX)  NULL,
    ExchangeRateArsUsd  DECIMAL(18,2)  NOT NULL DEFAULT 1200.00,
    DisplayCurrency     NVARCHAR(3)    NOT NULL DEFAULT 'ARS', -- 'ARS' | 'USD'
    CareerName          NVARCHAR(120)  NOT NULL DEFAULT 'Ingeniería / Sistemas',
    TotalCareerSubjects INT            NOT NULL DEFAULT 36,
    EnabledModulesJson  NVARCHAR(300)  NOT NULL DEFAULT '["dump","calendario","cerebro"]',
    CreatedAt           DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt           DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME()
);

/* ----------------------------------------------------------------------------
   1. KNOWLEDGE GRAPH: DUMP POR BLOQUES, TEMAS & BACKLINKS BIDIRECCIONALES
   ---------------------------------------------------------------------------- */
CREATE TABLE JarvisTopic (
    TopicId     NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId      NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Name        NVARCHAR(100) NOT NULL,
    Slug        NVARCHAR(100) NOT NULL,
    Kind        NVARCHAR(30)  NOT NULL, -- proyecto | cliente | persona | maquina | materia | tema
    AliasesJson NVARCHAR(MAX) NOT NULL DEFAULT '[]', -- JSON array de alias: ["hi","creality hi"]
    ColorHex    NVARCHAR(16)  NOT NULL DEFAULT '#22d3ee',
    UpdatedAt   DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE DumpBlock (
    BlockId     NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId      NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    BlockDate   DATE          NOT NULL,
    ParentId    NVARCHAR(64)  NULL FOREIGN KEY REFERENCES DumpBlock(BlockId),
    BlockText   NVARCHAR(MAX) NOT NULL,
    SortOrder   INT           NOT NULL DEFAULT 0,
    Source      NVARCHAR(20)  NOT NULL DEFAULT 'web', -- 'web' | 'telegram_text' | 'telegram_voice'
    CreatedAt   DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt   DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
CREATE INDEX IX_DumpBlock_UserDate ON DumpBlock(UserId, BlockDate DESC, SortOrder);

CREATE TABLE EntityLink (
    LinkId      NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId      NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    FromType    NVARCHAR(25)  NOT NULL, -- dump | task | transaction | card | note | order3d | printer | topic
    FromId      NVARCHAR(64)  NOT NULL,
    ToType      NVARCHAR(25)  NOT NULL,
    ToId        NVARCHAR(64)  NOT NULL,
    Origin      NVARCHAR(15)  NOT NULL DEFAULT 'auto', -- 'auto' | 'manual'
    Label       NVARCHAR(150) NULL,
    CreatedAt   DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
CREATE INDEX IX_EntityLink_From ON EntityLink(UserId, FromType, FromId);
CREATE INDEX IX_EntityLink_To   ON EntityLink(UserId, ToType, ToId);

/* ----------------------------------------------------------------------------
   2. MÓDULO CALENDARIO (RUTINA, MICRO-HÁBITOS, ROLLOVER & RECOMPENSAS)
   ---------------------------------------------------------------------------- */
CREATE TABLE TaskTemplate (
    TemplateId      NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId          NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Title           NVARCHAR(200) NOT NULL,
    Description     NVARCHAR(500) NULL,
    Category        NVARCHAR(20)  NOT NULL, -- 'mandatory' | 'optional' | 'reward'
    Icon            NVARCHAR(40)  NOT NULL DEFAULT 'check-circle',
    Area            NVARCHAR(25)  NULL,     -- send | 3d | facu | proyectos | salud | personal
    HasCounter      BIT           NOT NULL DEFAULT 0,
    TargetValue     DECIMAL(10,2) NULL,
    Unit            NVARCHAR(20)  NULL,
    RewardDuration  NVARCHAR(40)  NULL,
    ActiveDaysJson  NVARCHAR(50)  NULL,     -- ej: "[1,3,5]" (1=Lun..6=Sáb, 0=Dom)
    IsActive        BIT           NOT NULL DEFAULT 1
);

CREATE TABLE MicroHabitTemplate (
    HabitTemplateId NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId          NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Label           NVARCHAR(80)  NOT NULL,
    SortOrder       INT           NOT NULL DEFAULT 0,
    IsActive        BIT           NOT NULL DEFAULT 1
);

CREATE TABLE DailyRecord (
    RecordDate          DATE          NOT NULL,
    UserId              NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Note                NVARCHAR(MAX) NULL,
    Mood                NVARCHAR(20)  NULL, -- 'fire' | 'good' | 'scattered' | 'low'
    MandatoryCompleted  BIT           NOT NULL DEFAULT 0,
    UnlockedRewards     BIT           NOT NULL DEFAULT 0,
    ElevatedToBrainJson NVARCHAR(MAX) NULL, -- JSON trail de tareas elevadas a Cerebro ese día
    UpdatedAt           DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_DailyRecord PRIMARY KEY (UserId, RecordDate)
);

CREATE TABLE DailyTask (
    TaskId          NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId          NVARCHAR(64)  NOT NULL,
    RecordDate      DATE          NOT NULL,
    Title           NVARCHAR(200) NOT NULL,
    Description     NVARCHAR(500) NULL,
    Category        NVARCHAR(20)  NOT NULL, -- 'mandatory' | 'optional' | 'reward'
    Completed       BIT           NOT NULL DEFAULT 0,
    Icon            NVARCHAR(40)  NOT NULL DEFAULT 'check-circle',
    Area            NVARCHAR(25)  NULL,
    HasCounter      BIT           NOT NULL DEFAULT 0,
    TargetValue     DECIMAL(10,2) NULL,
    CurrentValue    DECIMAL(10,2) NULL,
    Unit            NVARCHAR(20)  NULL,
    RewardDuration  NVARCHAR(40)  NULL,
    Claimed         BIT           NOT NULL DEFAULT 0,
    IsOneOff        BIT           NOT NULL DEFAULT 0,
    RolledOverFrom  DATE          NULL,     -- Fecha original si vino por Rollover
    RolloverCount   INT           NOT NULL DEFAULT 0,
    LinkedCardId    NVARCHAR(64)  NULL,     -- Vínculo vivo con BrainCard
    SubtasksJson    NVARCHAR(MAX) NULL,     -- JSON array [{id,text,done}]
    UpdatedAt       DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_DailyTask_Record FOREIGN KEY (UserId, RecordDate)
        REFERENCES DailyRecord(UserId, RecordDate) ON DELETE CASCADE
);
CREATE INDEX IX_DailyTask_UserDate ON DailyTask(UserId, RecordDate);

CREATE TABLE DailyMicroHabit (
    UserId      NVARCHAR(64) NOT NULL,
    RecordDate  DATE         NOT NULL,
    HabitId     NVARCHAR(64) NOT NULL,
    Label       NVARCHAR(80) NOT NULL,
    Done        BIT          NOT NULL DEFAULT 0,
    CONSTRAINT PK_DailyMicroHabit PRIMARY KEY (UserId, RecordDate, HabitId),
    CONSTRAINT FK_DailyMicroHabit_Record FOREIGN KEY (UserId, RecordDate)
        REFERENCES DailyRecord(UserId, RecordDate) ON DELETE CASCADE
);

/* ----------------------------------------------------------------------------
   3. MÓDULO FINANZAS (ARS/USD, PRESUPUESTOS, METAS, FIJOS, CUOTAS, DEUDAS, CRÉDITOS)
   ---------------------------------------------------------------------------- */
CREATE TABLE FinanceTransaction (
    TxId        NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId      NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Title       NVARCHAR(200) NOT NULL,
    Amount      DECIMAL(18,2) NOT NULL,
    Currency    NVARCHAR(3)   NOT NULL DEFAULT 'ARS', -- 'ARS' | 'USD'
    TxType      NVARCHAR(15)  NOT NULL, -- 'income' | 'expense'
    Category    NVARCHAR(30)  NOT NULL, -- sueldo | freelance | comida | transporte | ocio | salud | servicios | vivienda | compras | otros
    TxDate      DATE          NOT NULL,
    Note        NVARCHAR(500) NULL,
    SourceType  NVARCHAR(25)  NOT NULL DEFAULT 'manual', -- manual | subscription | installment | credit | shopping | telegram
    SourceId    NVARCHAR(64)  NULL,
    CreatedAt   DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
CREATE INDEX IX_FinanceTx_UserDate ON FinanceTransaction(UserId, TxDate DESC);

CREATE TABLE FinanceBudget (
    BudgetId    NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId      NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Category    NVARCHAR(30)  NOT NULL,
    LimitAmount DECIMAL(18,2) NOT NULL,
    Currency    NVARCHAR(3)   NOT NULL DEFAULT 'ARS'
);

CREATE TABLE FinanceGoal (
    GoalId        NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId        NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Title         NVARCHAR(150) NOT NULL,
    TargetAmount  DECIMAL(18,2) NOT NULL,
    CurrentAmount DECIMAL(18,2) NOT NULL DEFAULT 0,
    Currency      NVARCHAR(3)   NOT NULL DEFAULT 'USD',
    Icon          NVARCHAR(30)  NULL,
    Color         NVARCHAR(30)  NULL,
    Deadline      DATE          NULL
);

CREATE TABLE FinanceSubscription (
    SubId          NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId         NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Title          NVARCHAR(150) NOT NULL,
    Amount         DECIMAL(18,2) NOT NULL,
    Currency       NVARCHAR(3)   NOT NULL DEFAULT 'ARS',
    Category       NVARCHAR(30)  NOT NULL,
    DueDay         INT           NOT NULL, -- 1..31
    PaidMonthsJson NVARCHAR(MAX) NOT NULL DEFAULT '[]', -- ["2026-12"]
    IsActive       BIT           NOT NULL DEFAULT 1
);

CREATE TABLE FinanceInstallment (
    InstId            NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId            NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Title             NVARCHAR(150) NOT NULL,
    CardName          NVARCHAR(80)  NOT NULL,
    TotalAmount       DECIMAL(18,2) NOT NULL,
    Currency          NVARCHAR(3)   NOT NULL DEFAULT 'ARS',
    TotalInstallments INT           NOT NULL,
    PaidInstallments  INT           NOT NULL DEFAULT 0,
    StartMonth        NVARCHAR(7)   NOT NULL, -- 'YYYY-MM'
    Category          NVARCHAR(30)  NOT NULL,
    PaidMonthsJson    NVARCHAR(MAX) NOT NULL DEFAULT '[]'
);

CREATE TABLE FinanceDebt (
    DebtId      NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId      NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Person      NVARCHAR(100) NOT NULL,
    Description NVARCHAR(250) NOT NULL,
    Amount      DECIMAL(18,2) NOT NULL,
    Currency    NVARCHAR(3)   NOT NULL DEFAULT 'ARS',
    Direction   NVARCHAR(20)  NOT NULL, -- 'owed_to_me' | 'i_owe'
    Settled     BIT           NOT NULL DEFAULT 0,
    DebtDate    DATE          NOT NULL
);

CREATE TABLE FinanceCredit (
    CreditId    NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId      NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Provider    NVARCHAR(120) NOT NULL, -- 'Crédito Ualá', 'Crédito Mercado Pago'
    TotalAmount DECIMAL(18,2) NOT NULL,
    PaidAmount  DECIMAL(18,2) NOT NULL DEFAULT 0,
    Currency    NVARCHAR(3)   NOT NULL DEFAULT 'ARS',
    Note        NVARCHAR(300) NULL
);

/* ----------------------------------------------------------------------------
   4. MÓDULO CEREBRO, GRANJA 3D & STOCK FILAMENTOS
   ---------------------------------------------------------------------------- */
CREATE TABLE BrainCard (
    CardId         NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId         NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Title          NVARCHAR(250) NOT NULL,
    Description    NVARCHAR(MAX) NULL,
    ColumnId       NVARCHAR(20)  NOT NULL, -- urgente | planificar | delegar | recordatorio
    Area           NVARCHAR(25)  NOT NULL DEFAULT 'personal',
    Person         NVARCHAR(80)  NULL,
    DueDate        DATE          NULL,
    Completed      BIT           NOT NULL DEFAULT 0,
    SubtasksJson   NVARCHAR(MAX) NULL,
    LinkedTaskId   NVARCHAR(64)  NULL,     -- Vínculo vivo con DailyTask
    LinkedTaskDate DATE          NULL,
    OriginDate     DATE          NULL,     -- Fecha desde donde se elevó
    CreatedAt      DATE          NOT NULL,
    UpdatedAt      DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE Printer3D (
    PrinterId      NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId         NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Name           NVARCHAR(120) NOT NULL,
    Nickname       NVARCHAR(40)  NOT NULL, -- Hi, Messi, WD, AK2N
    Model          NVARCHAR(120) NOT NULL,
    Status         NVARCHAR(20)  NOT NULL DEFAULT 'idle', -- printing | idle | maintenance
    CurrentJob     NVARCHAR(250) NULL,
    Filament       NVARCHAR(120) NULL,
    EstimatedHours NVARCHAR(40)  NULL,
    Note           NVARCHAR(400) NULL
);

CREATE TABLE Order3D (
    OrderId           NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId            NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Client            NVARCHAR(100) NOT NULL,
    Title             NVARCHAR(250) NOT NULL,
    QuantityDone      INT           NOT NULL DEFAULT 0,
    QuantityTotal     INT           NOT NULL DEFAULT 1,
    Stage             NVARCHAR(25)  NOT NULL DEFAULT 'en_cola', -- modelando | en_cola | imprimiendo | postproceso | listo
    PriceArs          DECIMAL(18,2) NULL,
    AssignedPrinterId NVARCHAR(64)  NULL FOREIGN KEY REFERENCES Printer3D(PrinterId),
    DueDate           DATE          NULL,
    Note              NVARCHAR(400) NULL
);

CREATE TABLE FilamentStock (
    StockId        NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId         NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Name           NVARCHAR(120) NOT NULL,
    ColorHex       NVARCHAR(16)  NOT NULL DEFAULT '#94a3b8',
    Material       NVARCHAR(40)  NOT NULL DEFAULT 'PLA',
    GramsRemaining INT           NOT NULL DEFAULT 1000,
    MaxCapacity    INT           NOT NULL DEFAULT 1000,
    SpoolPriceArs  DECIMAL(18,2) NOT NULL DEFAULT 22000,
    LowThreshold   INT           NOT NULL DEFAULT 250,
    IsAccessory    BIT           NOT NULL DEFAULT 0,
    Unit           NVARCHAR(10)  NOT NULL DEFAULT 'g'
);

CREATE TABLE BrainNote (
    NoteId    NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId    NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Title     NVARCHAR(200) NOT NULL,
    Content   NVARCHAR(MAX) NOT NULL,
    Area      NVARCHAR(25)  NOT NULL DEFAULT 'personal',
    Pinned    BIT           NOT NULL DEFAULT 0,
    UpdatedAt DATE          NOT NULL
);

/* ----------------------------------------------------------------------------
   5. MÓDULO SALUD (COMIDAS, LISTA DE COMPRAS, MEDICACIÓN & TURNOS)
   ---------------------------------------------------------------------------- */
CREATE TABLE HealthMealPlan (
    UserId    NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    DayKey    NVARCHAR(5)   NOT NULL, -- lun | mar | mie | jue | vie | sab | dom
    Desayuno  NVARCHAR(200) NULL,
    Almuerzo  NVARCHAR(200) NULL,
    Merienda  NVARCHAR(200) NULL,
    Cena      NVARCHAR(200) NULL,
    CONSTRAINT PK_HealthMealPlan PRIMARY KEY (UserId, DayKey)
);

CREATE TABLE ShoppingItem (
    ItemId       NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId       NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Name         NVARCHAR(150) NOT NULL,
    Quantity     NVARCHAR(60)  NULL,
    Category     NVARCHAR(25)  NOT NULL DEFAULT 'super', -- verdu_carne | super | casa | farmacia | insumos_3d
    Checked      BIT           NOT NULL DEFAULT 0,
    EstimatedArs DECIMAL(18,2) NULL
);

CREATE TABLE MedicationTracker (
    MedId          NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId         NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Name           NVARCHAR(150) NOT NULL,
    ScheduleNote   NVARCHAR(250) NULL,
    DosesRemaining INT           NOT NULL DEFAULT 0,
    AlertThreshold INT           NOT NULL DEFAULT 1,
    HistoryJson    NVARCHAR(MAX) NOT NULL DEFAULT '[]' -- ["2026-12-08","2026-12-15"]
);

CREATE TABLE MedicalAppointment (
    AptId      NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId     NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Title      NVARCHAR(200) NOT NULL,
    Place      NVARCHAR(150) NULL,
    AptDate    DATE          NOT NULL,
    AptTime    NVARCHAR(10)  NULL,
    Notes      NVARCHAR(400) NULL,
    Completed  BIT           NOT NULL DEFAULT 0
);

/* ----------------------------------------------------------------------------
   6. MÓDULO FACU & SESIONES DE FOCO
   ---------------------------------------------------------------------------- */
CREATE TABLE FacuSubject (
    SubjectId     NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId        NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Code          NVARCHAR(20)  NOT NULL,
    Name          NVARCHAR(150) NOT NULL,
    YearLevel     INT           NULL,
    Status        NVARCHAR(20)  NOT NULL DEFAULT 'cursando', -- cursando | regular | final | aprobada
    ClassesDone   INT           NOT NULL DEFAULT 0,
    ClassesTotal  INT           NOT NULL DEFAULT 20,
    NextExamDate  DATE          NULL,
    NextExamLabel NVARCHAR(100) NULL,
    Correlatives  NVARCHAR(250) NULL,
    Notes         NVARCHAR(MAX) NULL,
    GradesJson    NVARCHAR(MAX) NOT NULL DEFAULT '[]',
    LinksJson     NVARCHAR(MAX) NOT NULL DEFAULT '[]'
);

CREATE TABLE FacuScheduleSlot (
    SlotId      NVARCHAR(64) NOT NULL PRIMARY KEY,
    UserId      NVARCHAR(64) NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    DayKey      NVARCHAR(5)  NOT NULL, -- lun..sab
    StartTime   NVARCHAR(10) NOT NULL,
    EndTime     NVARCHAR(10) NOT NULL,
    SubjectCode NVARCHAR(20) NOT NULL,
    Room        NVARCHAR(80) NULL
);

CREATE TABLE FocusSession (
    SessionId  NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId     NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    FocusDate  DATE          NOT NULL,
    Category   NVARCHAR(25)  NOT NULL, -- estudio | laburo | proyectos | 3d | chill
    Minutes    INT           NOT NULL,
    Note       NVARCHAR(250) NULL,
    CreatedAt  DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

/* ----------------------------------------------------------------------------
   7. MÓDULO PROYECTOS TECH & LABURO (PROPIOS, CLIENTES & FREELANCE)
   ---------------------------------------------------------------------------- */
CREATE TABLE TechProject (
    ProjectId      NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId         NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    Code           NVARCHAR(10)  NOT NULL, -- ej. JRV, SND, HEL
    Name           NVARCHAR(160) NOT NULL,
    Summary        NVARCHAR(400) NULL,
    Kind           NVARCHAR(20)  NOT NULL DEFAULT 'propio',  -- propio | cliente | freelance
    Status         NVARCHAR(20)  NOT NULL DEFAULT 'en_foco', -- en_foco | idea | pausado | bloqueado | produccion | archivado
    ClientName     NVARCHAR(140) NULL,     -- ej. Ana (BFG) - Sendbox
    StackJson      NVARCHAR(MAX) NOT NULL DEFAULT '[]',
    LastProgress   NVARCHAR(500) NULL,     -- "¿En qué quedé?"
    NextStep       NVARCHAR(500) NULL,     -- Próximo paso concreto
    Blocker        NVARCHAR(400) NULL,
    RepoUrl        NVARCHAR(300) NULL,
    DeployUrl      NVARCHAR(300) NULL,
    LocalPath      NVARCHAR(300) NULL,
    InfraSummary   NVARCHAR(300) NULL,     -- ej. VPS + SQL Server + GeneXus
    TechNotes      NVARCHAR(MAX) NULL,
    LinksJson      NVARCHAR(MAX) NOT NULL DEFAULT '[]',
    EstimatedHours DECIMAL(10,2) NULL,
    LoggedHours    DECIMAL(10,2) NOT NULL DEFAULT 0,
    BudgetAmount   DECIMAL(18,2) NULL,
    BudgetCurrency NVARCHAR(5)   NOT NULL DEFAULT 'ARS', -- ARS | USD
    BillingStatus  NVARCHAR(25)  NULL,     -- sin_cotizar | presupuestado | en_curso | cobrado_parcial | cobrado
    CreatedAt      DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt      DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE TechProjectItem (
    ItemId            NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId            NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    ProjectId         NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES TechProject(ProjectId) ON DELETE CASCADE,
    Title             NVARCHAR(250) NOT NULL,
    Kind              NVARCHAR(20)  NOT NULL DEFAULT 'hito',  -- hito | bug | idea | infra
    Priority          NVARCHAR(10)  NOT NULL DEFAULT 'media', -- alta | media | baja
    Done              BIT           NOT NULL DEFAULT 0,
    SentToRoutineDate DATE          NULL,
    CreatedAt         DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    DoneAt            DATETIME2     NULL
);

CREATE TABLE TechProjectLog (
    LogId            NVARCHAR(64)  NOT NULL PRIMARY KEY,
    UserId           NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES JarvisUser(UserId),
    ProjectId        NVARCHAR(64)  NOT NULL FOREIGN KEY REFERENCES TechProject(ProjectId) ON DELETE CASCADE,
    Summary          NVARCHAR(500) NOT NULL,
    NextStepSnapshot NVARCHAR(500) NULL,
    Hours            DECIMAL(8,2)  NULL,
    CreatedAt        DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

/* ----------------------------------------------------------------------------
   8. LOG DE AUDITORÍA DE TELEGRAM (Evita procesar 2 veces el mismo UpdateId)
   ---------------------------------------------------------------------------- */
CREATE TABLE TelegramWebhookLog (
    TelegramUpdateId BIGINT        NOT NULL PRIMARY KEY,
    ChatId           NVARCHAR(64)  NOT NULL,
    MessageType      NVARCHAR(20)  NOT NULL, -- 'text' | 'voice' | 'command'
    RawText          NVARCHAR(MAX) NULL,
    ParsedAction     NVARCHAR(40)  NULL,     -- 'dump' | 'expense' | 'task' | 'shopping' | 'ignored'
    TargetEntityId   NVARCHAR(64)  NULL,
    ProcessedAt      DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
