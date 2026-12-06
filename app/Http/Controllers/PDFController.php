<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Actions\RenderCv;
use App\Models\Click;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Response as ResponseFactory;

final class PDFController extends Controller
{
    public function cv(Request $request, RenderCv $renderCv): Response
    {
        Click::create([
            'user_agent' => $request->userAgent(),
        ]);

        return $this->pdfResponse($renderCv->pdf());
    }

    /**
     * Return the PDF bytes through Laravel's response pipeline so middleware
     * (security headers, CSP) still applies, instead of echoing them directly.
     */
    private function pdfResponse(string $bytes): Response
    {
        return ResponseFactory::make($bytes, headers: [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="cv_piero_nanni.pdf"',
        ]);
    }
}
