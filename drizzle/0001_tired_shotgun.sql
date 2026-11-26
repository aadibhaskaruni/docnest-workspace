CREATE TABLE `document_shares` (
	`document_id` varchar(40) NOT NULL,
	`member_id` varchar(40) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `document_shares_document_id_member_id_pk` PRIMARY KEY(`document_id`,`member_id`)
);
--> statement-breakpoint
CREATE TABLE `documents` (
	`id` varchar(40) NOT NULL,
	`title` varchar(120) NOT NULL,
	`content` longtext NOT NULL,
	`owner_id` varchar(40) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `documents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `workspace_members` (
	`id` varchar(40) NOT NULL,
	`name` varchar(100) NOT NULL,
	`email` varchar(160) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `workspace_members_id` PRIMARY KEY(`id`),
	CONSTRAINT `workspace_members_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
ALTER TABLE `document_shares` ADD CONSTRAINT `document_shares_document_id_documents_id_fk` FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `document_shares` ADD CONSTRAINT `document_shares_member_id_workspace_members_id_fk` FOREIGN KEY (`member_id`) REFERENCES `workspace_members`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `documents` ADD CONSTRAINT `documents_owner_id_workspace_members_id_fk` FOREIGN KEY (`owner_id`) REFERENCES `workspace_members`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `document_shares_member_idx` ON `document_shares` (`member_id`);--> statement-breakpoint
CREATE INDEX `documents_owner_idx` ON `documents` (`owner_id`);--> statement-breakpoint
CREATE INDEX `documents_updated_idx` ON `documents` (`updated_at`);