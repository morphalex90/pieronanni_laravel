<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Project;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Project>
 */
final class ProjectFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'job_id' => fake()->numberBetween(1, 10),
            'title' => fake()->title(),
            'url' => fake()->url(),
            'github' => fake()->url(),
            'description' => fake()->sentence(50),
            'description_cv' => fake()->words(25, true),
            'published_at' => fake()->dateTimeThisDecade(),
        ];
    }

    /**
     * A project left out of the CV. ProjectObserver forces new projects into the CV, so the flag is cleared after creation.
     */
    public function hiddenFromCv(): static
    {
        return $this->afterCreating(function (Project $project): void {
            $project->update(['is_visible_in_cv' => false]);
        });
    }
}
