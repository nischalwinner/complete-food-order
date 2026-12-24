import { ArgumentsHost, Catch, ConflictException } from "@nestjs/common";
import { BaseExceptionFilter } from "@nestjs/core";
import { Prisma } from "@prisma/client";

const UNIQUE_VIOLATION = "P2002";

@Catch(Prisma.PrismaClientKnownRequestError)
export class UniqueConflictFilter extends BaseExceptionFilter {
  catch(error: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost): void {
    super.catch(
      error.code === UNIQUE_VIOLATION
        ? new ConflictException("That name, number or code is already in use.")
        : error,
      host
    );
  }
}
