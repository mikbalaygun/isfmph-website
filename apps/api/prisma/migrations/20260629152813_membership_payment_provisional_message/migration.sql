-- AlterTable
ALTER TABLE "membership_payment_settings" ADD COLUMN     "provisional_message" TEXT NOT NULL DEFAULT 'Thank you very much for applying to International Society of Freediving Medicine & Physiology. Our board reviews applications every 3 months. Once the provisional acceptance is granted, you will be required to pay the membership fee to complete the membership. We will send you the payment details separately.',
ADD COLUMN     "show_bank_details" BOOLEAN NOT NULL DEFAULT false;
