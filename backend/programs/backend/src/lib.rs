use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, MintTo, Token, TokenAccount, Transfer};
use anchor_spl::associated_token::AssociatedToken;

declare_id!("CjZyGx4CsecGqqNQkdCa8A71HTPzeDTEU2VaPNEQNpCg");

#[program]
pub mod backend {
    use super::*;

    // 1. COIN LAUNCH KARNA (Template 2)
    pub fn launch_coin(ctx: Context<LaunchCoin>, amount: u64) -> Result<()> {
        let cpi_accounts = MintTo {
            mint: ctx.accounts.mint_account.to_account_info(),
            to: ctx.accounts.user_ata.to_account_info(),
            authority: ctx.accounts.user.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        token::mint_to(cpi_ctx, amount * 1_000_000_000)?;
        Ok(())
    }

    // 2. COIN TRANSFER KARNA (Template 3)
    pub fn transfer_coin(ctx: Context<TransferCoin>, amount: u64) -> Result<()> {
        let cpi_accounts = Transfer {
            from: ctx.accounts.sender_ata.to_account_info(),
            to: ctx.accounts.receiver_ata.to_account_info(),
            authority: ctx.accounts.sender.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        token::transfer(cpi_ctx, amount * 1_000_000_000)?;
        Ok(())
    }

    // 3. VAULT BANAO (Template 4)
    pub fn initialize_vault(ctx: Context<InitializeVault>) -> Result<()> {
        ctx.accounts.vault_state.bump = ctx.bumps.vault_state;
        Ok(())
    }

    // 4. DEPOSIT IN VAULT (Template 4)
    pub fn deposit(ctx: Context<VaultAction>, amount: u64) -> Result<()> {
        let cpi_accounts = Transfer {
            from: ctx.accounts.user_ata.to_account_info(),
            to: ctx.accounts.vault_ata.to_account_info(),
            authority: ctx.accounts.user.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        token::transfer(cpi_ctx, amount * 1_000_000_000)?;
        Ok(())
    }

    // 5. WITHDRAW FROM VAULT (Template 4)
    pub fn withdraw(ctx: Context<VaultAction>, amount: u64) -> Result<()> {
        let vault_state = &ctx.accounts.vault_state;
        let mint_key = ctx.accounts.mint_account.key();
        let bump = vault_state.bump;
        let signer_seeds: &[&[&[u8]]] = &[&[b"vault", mint_key.as_ref(), &[bump]]];

        let cpi_accounts = Transfer {
            from: ctx.accounts.vault_ata.to_account_info(),
            to: ctx.accounts.user_ata.to_account_info(),
            authority: ctx.accounts.vault_state.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, signer_seeds);
        token::transfer(cpi_ctx, amount * 1_000_000_000)?;
        Ok(())
    }
}

// ---------------------------------------------------
// ACCOUNTS VALIDATION
// ---------------------------------------------------

#[derive(Accounts)]
pub struct LaunchCoin<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(init, payer = user, mint::decimals = 9, mint::authority = user)]
    pub mint_account: Account<'info, Mint>,
    #[account(init_if_needed, payer = user, associated_token::mint = mint_account, associated_token::authority = user)]
    pub user_ata: Account<'info, TokenAccount>,
    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct TransferCoin<'info> {
    #[account(mut)]
    pub sender: Signer<'info>,
    pub mint_account: Account<'info, Mint>,
    #[account(mut, associated_token::mint = mint_account, associated_token::authority = sender)]
    pub sender_ata: Account<'info, TokenAccount>,
    /// CHECK: Safe
    pub receiver: UncheckedAccount<'info>,
    #[account(init_if_needed, payer = sender, associated_token::mint = mint_account, associated_token::authority = receiver)]
    pub receiver_ata: Account<'info, TokenAccount>,
    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct InitializeVault<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    pub mint_account: Account<'info, Mint>,
    #[account(init, payer = user, space = 8 + 1, seeds = [b"vault", mint_account.key().as_ref()], bump)]
    pub vault_state: Account<'info, VaultState>,
    #[account(init, payer = user, token::mint = mint_account, token::authority = vault_state, seeds = [b"vault_ata", mint_account.key().as_ref()], bump)]
    pub vault_ata: Account<'info, TokenAccount>,
    pub system_program: Program<'info, System>,
    pub token_program: Program<'info, Token>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct VaultAction<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(mut)]
    pub user_ata: Account<'info, TokenAccount>,
    #[account(mut, seeds = [b"vault_ata", mint_account.key().as_ref()], bump)]
    pub vault_ata: Account<'info, TokenAccount>,
    #[account(seeds = [b"vault", mint_account.key().as_ref()], bump)]
    pub vault_state: Account<'info, VaultState>,
    pub mint_account: Account<'info, Mint>,
    pub token_program: Program<'info, Token>,
}

#[account]
pub struct VaultState {
    pub bump: u8,
}